// escenas_n_glorietas.js — «Glorietas especiales» (GE-01…). Casos nuevos del 28/12/2026. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Turboglorieta, glorieta partida y líneas de dentro del anillo (interior): glorietas_especiales.js. Semáforos (semGlorieta): piezas_n_glorietas.js.
// Quien cruza el centro (avenida o tranvía) lleva atraviesa: true y un recorrido recto (cruza).
import { carrilTurbo, trazaRamal } from './glorietas_especiales.js?v=dfa8ecfbdb';
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, BLANCO = 0xe9e9ee, NARANJA = 0xe08a1e;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3, NOR = 'Norma';
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const otro = (id, color, nombre = id, tipo = 'turismo') => (ruta, x = {}) => ({ id, nombre, tipo, color, ruta, ...x });
const B = otro('B', ROJO), C = otro('C', VERDE), D = otro('D', NARANJA), T = otro('T', BLANCO, 'Tranvía', 'tranvia');
const cruza = (y, haciaEste) => ({ traza: [haciaEste ? [[-48, y], [0, y], [48, y]] : [[48, y], [0, y], [-48, y]]] }), igual = v => ({ llega: v, anillo: v, sale: v });
const recto = { atraviesa: true, cede: false };

export const GRUPOS_N_GLORIETAS = [{ id: 'n_glorietas', nombre: 'Glorietas especiales' }];

const TURBO = { carriles: 3, ent: 2, sal: 1, turbo: true }, izqS = carrilTurbo(SUR, 'izq'), izqE = carrilTurbo(ESTE, 'izq');
const PARTIDA = { carriles: 1, R0: 17, partida: { eje: 0 } }, YC = 3.5;      // YC: carril de la avenida, a 3,5 m de su eje
const TRANVIA = { carriles: 1, R0: 17, med: 3.7, partida: { eje: 0, via: true } };
export const V_TRAM = [[14.5, 60]], V_ESTE = [[6.2, 11]];      // verde de la línea del anillo y de la entrada este

const DOBLE = { carriles: 2, ent: 2, sal: 2 };
// GE-05: guía entre los dos carriles que salen: del borde entre carriles del anillo al borde entre carriles de la salida norte
const GUIA5 = [[14.26, 7.24], [13.11, 9.17], [11.7, 10.92], [10.44, 12.31], [9.3, 13.79], [8.36, 15.26], [7.56, 16.82], [6.86, 18.56], [6.33, 20.36], [5.94, 22.19]];
// GE-06: verdes de la línea del anillo (a G6 grados del brazo) y de las entradas este y oeste
export const G6 = 24, V6 = [[15.5, 60]], V6E = [[8.2, 12.6]];
// GE-07: camión en el carril izquierdo y moto por fuera
const A7 = { s0: 67.5, v0: 0 }, CAMION7 = { id: 'K', nombre: 'Camión', tipo: 'rigido', color: BLANCO, ruta: { entra: SUR, cEnt: 0, anillo: 0, salidas: 3, cSal: 0 }, s0: 64.5, v0: 0, paraEn: [{ s: 64.5, hasta: 2.1 }], avisos: [{ t: 2.3, suceso: 'arranca' }] }, M7 = { id: 'M', nombre: 'Moto', tipo: 'moto', color: ROJO, ruta: { entra: OESTE, cEnt: 1, anillo: 1, salidas: 2, cSal: 1 }, s0: 14, atento: false, avisos: [{ t: 7.2, suceso: 'pasa' }] };
// GE-08: el ramal exterior del brazo sur al este (RR en glorietas_especiales.js) y dónde está su ceda (node ../ramal.mjs)
const RAMAL8 = { traza: trazaRamal({ med: 1.5, nEnt: 1, nSal: 1, w: 4, ramal: SUR }) }, CEDA8 = [24.76, -8.86];

export const ESCENAS_N_GLORIETAS = [
  {
    id: 'GE-01', doc: 'GL-01', grupo: 'n_glorietas', corto: 'La turboglorieta', titulo: 'Turboglorieta: tu carril se convierte en salida', yo: 'A', dur: 60, urbana: false,
    glorieta: TURBO, norma: 'RGC anexo I, marca M-5.7 (selección de carril) y marcas continuas M-2.1; arts. 74.2 y 57.1.c', fuente: 'Norma e interpretación',
    mirada: { t: 15.4, pista: 'El separador y el pico delante de la salida', donde: { x: -21, y: 0 }, conflicto: 'B gira por el otro lado del bordillo', falsas: ['El panel de flechas del centro', 'La entrada norte, vacía'], otros: ['B se para en mitad del anillo', 'Un coche entra sin ceder el paso'] },
    variantes: [
      { n: 'Bien: sale por donde lleva el carril', ok: true,
        actores: [A({ ...izqS, salidas: 3 }, { s0: 22, avisos: [{ t: 9, suceso: 'pierde' }] }), B({ ...izqE, salidas: 3 }, { s0: 4, vel: { anillo: 18 } })],
        textos: { inicio: 'Turboglorieta: cada carril lleva a sus salidas y un bordillo los separa. Quieres salir por la segunda.', 'A:pierde': 'Se te pasa la segunda. Tu carril ya solo va a la siguiente.', 'A:sale': 'A sale por ella, avisando, y buscará cómo volver.', fin: 'En una glorieta normal darías otra vuelta. Aquí no se puede: el carril se elige antes de entrar.' } },
      { n: 'Mal: quiere dar otra vuelta', ok: false,
        actores: [A({ ...izqS, salidas: 4, cambios: [...izqS.cambios, { en: 262, a: 1.05, dur: 34, cede: false }] }, { s0: 22, atento: false, avisos: [{ t: 9, suceso: 'pierde' }] }), B({ ...izqE, salidas: 3 }, { s0: 4, vel: { anillo: 18 } })],
        textos: { inicio: 'Turboglorieta: cada carril lleva a sus salidas y un bordillo los separa. Quieres salir por la segunda.', 'A:pierde': 'Se te pasa la segunda. Tu carril ya solo va a la siguiente.', 'A:cambia0': 'A avisa a la izquierda, quiere seguir girando y se sube al separador.', choque: 'Golpe. Al otro lado del bordillo iba B.', fin: 'El separador no se cruza. Equivocarse de salida cuesta unos minutos; esto, mucho más.' } },
    ],
  },
  {
    id: 'GE-02', doc: 'GL-02', grupo: 'n_glorietas', corto: 'La glorieta partida', titulo: 'Una avenida cruza la isleta: antes de ella tienes un ceda', yo: 'A', dur: 50, urbana: true,
    glorieta: PARTIDA, norma: 'RGC arts. 56.5 y 58.1; señal R-1. Glorieta partida: definición 79 del anexo de la Ley de Tráfico (RD 1428/2003, disp. final 1.ª)', fuente: NOR, senales: [{ tipo: 'R-3', q: ESTE, d: 24 }, { tipo: 'R-3', q: OESTE, d: 24 }, { tipo: 'R-301', texto: '30', q: SUR, d: 30 }],
    mirada: { t: 7.2, pista: 'Un ceda dentro y la avenida que cruza', donde: { x: 22, y: -10 }, conflicto: 'B y C no van a frenar', falsas: ['Ya estás dentro: pasas tú', 'La entrada norte, vacía'], otros: ['Un peatón cruza la isleta', 'B y C salen antes que tú'] },
    variantes: [
      { n: 'Bien: cede a la avenida', ok: true,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 26, interior: [{ ang: 'linea', a: ['B', 'C'] }] }), B(cruza(YC, false), { ...recto, vel: igual(30), s0: 12 }), C(cruza(-YC, true), { ...recto, vel: igual(30), s0: 18 })],
        textos: { inicio: 'Parece una glorieta, pero una avenida cruza el centro. Quieres seguir de frente.', 'A:entra': 'El anillo está libre y A entra. Pero dentro hay otro ceda.', 'B:entra': 'A se para antes de la avenida. C y B pasan sin frenar: tienen prioridad.', 'A:pasaDentro': 'Libre a los dos lados. A cruza y sigue.', fin: 'Si una avenida la parte en dos, no vale lo de «el de dentro pasa». Manda la señal.' } },
      { n: 'Mal: «voy por dentro, paso yo»', ok: false,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 26, atento: false, interior: [{ ang: 'linea', cede: false }] }), B(cruza(YC, false), { ...recto, vel: igual(30), s0: 12 }), C(cruza(-YC, true), { ...recto, vel: igual(30), s0: 18 })],
        textos: { inicio: 'Parece una glorieta, pero una avenida cruza el centro. Quieres seguir de frente.', 'A:pasaDentro': 'A cree que dentro tiene preferencia y se salta el ceda.', choque: 'Golpe. La avenida no tenía que ceder.', fin: 'Estar dentro del anillo no te da el paso si tienes un ceda delante.' } },
      { n: 'Otra ocasión: vas por la avenida', ok: true,
        actores: [A(cruza(YC, false), { ...recto, vel: igual(30), s0: 12 }), B({ entra: SUR, salidas: 2 }, { s0: 26, interior: [{ ang: 'linea', a: ['A', 'C'] }] }), C(cruza(-YC, true), { ...recto, vel: igual(30), s0: 18 })],
        textos: { inicio: 'Ahora vas por la avenida. B viene por el anillo, por tu izquierda.', 'B:cedeDentro': 'B tiene un ceda. A levanta el pie por si acaso, pero sigue.', 'A:entra': 'A pasa por el centro, sin girar.', 'B:pasaDentro': 'Después cruza B.', fin: 'Por la avenida tienes prioridad. Mira igual: alguno creerá que la tiene él.' } },
    ],
  },
  {
    id: 'GE-03', doc: 'GL-05', grupo: 'n_glorietas', corto: 'El intermitente olvidado', titulo: 'Lleva puesto el derecho, pero no sale', yo: 'A', dur: 40,
    glorieta: { carriles: 1 }, norma: 'RGC arts. 56.5, 57.1.c, 58.1 y 109.2; señal R-1', fuente: 'Norma y prudencia', senales: [{ tipo: 'R-301', texto: '30', q: SUR, d: 26 }],
    mirada: { t: 5.4, pista: 'B avisa, pero sus ruedas siguen el anillo', donde: 'B', conflicto: 'B te cruza por delante', falsas: ['El intermitente de B: sale seguro', 'La salida sur, vacía'], otros: ['B se para dentro del anillo', 'B sale por donde avisa'] },
    variantes: [
      { n: 'Bien: espera a ver qué hace', ok: true,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 17.5, t0: 0.6 }), B({ entra: NORTE, salidas: 3, intFalso: [62, 262] }, { s0: 61, atento: false })],
        textos: { inicio: 'B va por la glorieta con el intermitente derecho puesto.', 'A:cede': 'A no se fía de la luz. Mira las ruedas: siguen el anillo.', 'A:entra': 'B no salía por aquí. Ha pasado, y ahora entra A.', fin: 'El intermitente cuenta lo que alguien quiere hacer. Las ruedas, lo que hace.' } },
      { n: 'Mal: entra porque B avisa', ok: false,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 17.5, t0: 0.6, cede: false, atento: false, avisos: [{ t: 5.6, suceso: 'cree' }] }), B({ entra: NORTE, salidas: 3, intFalso: [62, 262] }, { s0: 61, atento: false })],
        textos: { inicio: 'B va por la glorieta con el intermitente derecho puesto.', 'A:cree': 'A ve la luz, da por hecho que sale y no frena.', choque: 'Golpe. B se había dejado el intermitente puesto.', fin: 'Quien entra cede. Que el otro avise mal no te quita el ceda.' } },
      { n: 'Otra ocasión: B sale de verdad', ok: true,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 17.5, t0: 0.6, interior: [{ entrada: true, sale: 'B' }] }), B({ entra: NORTE, salidas: 2, intFalso: [62, 100] }, { s0: 61, atento: false })],
        textos: { inicio: 'La misma luz en B. A llega al ceda.', 'B:sale': 'Ahora las ruedas giran hacia la salida. Esto sí lo confirma.', 'A:entra': 'Hueco claro: A entra sin esperar más.', fin: 'Luz y ruedas dicen lo mismo: puedes pasar.' } },
    ],
  },
  {
    id: 'GE-04', doc: 'TN-02', grupo: 'n_glorietas', corto: 'Un tranvía la cruza', titulo: 'Dentro de la glorieta, en rojo ante la vía del tranvía', yo: 'A', dur: 50,
    glorieta: TRANVIA, norma: 'RGC anexo I, 4.2.a y 4.4.2; arts. 56.3 y 59.1; señal P-6', fuente: NOR, senales: [{ tipo: 'P-6', q: SUR, d: 34 }, { tipo: 'P-6', q: NORTE, d: 34 }, { tipo: 'R-301', texto: '30', q: SUR, d: 60 }],
    pintadas: [{ que: 'railes', brazo: ESTE, a0: -150, a1: 150, b: [-1.75, 1.75], catenaria: true, postes: [-125, -95, -65, -36, -11, 11, 36, 65, 95, 125], borde: 3.35 }],
    semGlorieta: [{ donde: 'anillo', brazo: ESTE, verde: V_TRAM }, { donde: 'anillo', brazo: OESTE, verde: V_TRAM }, { donde: 'entrada', brazo: ESTE, verde: V_ESTE }, { donde: 'entrada', brazo: OESTE, verde: V_ESTE }, { donde: 'via', brazo: OESTE, luz: [[0, 'h'], [1.2, 'v'], [8.5, 'h']] }, { donde: 'via', brazo: ESTE, luz: [[0, 'h']] }],
    mirada: { t: 7.4, pista: 'Tu semáforo, dentro del anillo, sigue en rojo', donde: { x: 20, y: -9.5 }, conflicto: 'El tranvía sale de la isleta', falsas: ['B ha arrancado: es verde para todos', 'La catenaria'], otros: ['El de detrás no frena a tiempo', 'Un coche entra en el anillo'] },
    variantes: [
      { n: 'Bien: espera en su línea', ok: true,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 26, interior: [{ ang: 'linea', verde: V_TRAM }] }), B({ entra: ESTE, salidas: 1 }, { s0: 22, interior: [{ entrada: true, verde: V_ESTE }] }), T(cruza(-1.75, true), { ...recto, vel: igual(25), s0: 50 })],
        textos: { inicio: 'Una vía de tranvía cruza la glorieta por el centro. Ya vas por el anillo.', 'A:rojoDentro': 'Antes de la vía hay una línea y un semáforo en rojo. A frena.', 'B:entra': 'B arranca: su semáforo es otro y él no cruza la vía.', 'T:sale': 'El tranvía cruza entero. Por eso estaba A en rojo.', 'A:pasaDentro': 'Verde, vía libre y sitio al otro lado. A cruza de una vez.', fin: 'Cada línea tiene su semáforo. Estar dentro no te libra del tuyo.' } },
      { n: 'Mal: sale con los demás', ok: false,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 26, atento: false, interior: [{ ang: 'linea', verde: [[8.4, 60]] }] }), B({ entra: ESTE, salidas: 1 }, { s0: 22, interior: [{ entrada: true, verde: V_ESTE }] }), T(cruza(-1.75, true), { ...recto, vel: igual(25), s0: 50 })],
        textos: { inicio: 'Una vía de tranvía cruza la glorieta por el centro. Ya vas por el anillo.', 'B:entra': 'B arranca. A no mira qué semáforo es el suyo y sale también.', choque: 'Golpe con el tranvía, que no puede ni esquivar ni parar en seco.', fin: 'Que se muevan otros coches no dice nada de tu fase. Mira tu línea.' } },
    ],
  },
  {
    id: 'GE-05', doc: 'GL-03', grupo: 'n_glorietas', corto: 'Salen dos carriles', titulo: 'Dos carriles que salen juntos: cada uno por el suyo', yo: 'A', dur: 40,
    glorieta: DOBLE, guiaEntre: { pts: GUIA5 }, norma: 'RGC arts. 74.2 y 57.1.c; anexo I, marcas M-5.7 y de guía', fuente: 'Norma y criterio DGT',
    mirada: { t: 8, pista: 'Una guía lleva tu carril hasta la salida', donde: { x: 2, y: 16 }, conflicto: 'B sale a tu lado', falsas: ['Hay que salir siempre por fuera', 'La entrada este, vacía'], otros: ['B se para en el anillo', 'B entra detrás de ti'] },
    variantes: [
      { n: 'Bien: sigue la guía de su carril', ok: true,
        actores: [A({ entra: SUR, cEnt: 0, anillo: 0, salidas: 2, cSal: 0 }, { s0: 24 }), B({ entra: SUR, cEnt: 1, anillo: 1, salidas: 2, cSal: 1 }, { s0: 22 })],
        textos: { inicio: 'Entras por la izquierda y B por la derecha. Los dos vais de frente.', 'A:entra': 'Las marcas llevan los dos carriles hasta la misma salida, que también tiene dos.', 'A:sale': 'A sale por el izquierdo y B por el derecho, sin cruzarse.', fin: 'Si las marcas llevan tu carril hasta la salida, no hace falta pasarse al de fuera. Si no las hay, sí.' } },
      { n: 'Mal: se va fuera en el último momento', ok: false,
        actores: [A({ entra: SUR, cEnt: 0, anillo: 0, salidas: 2, cSal: 1, cambios: [{ en: 104, a: 1, dur: 30, cede: false }] }, { s0: 24, atento: false }), B({ entra: SUR, cEnt: 1, anillo: 1, salidas: 2, cSal: 1 }, { s0: 22, reac: 1 })],
        textos: { inicio: 'Entras por la izquierda y B por la derecha. Los dos vais de frente.', 'A:entra': 'Las marcas llevan los dos carriles hasta la misma salida, que también tiene dos.', choque: 'A cree que siempre se sale por fuera y se cruza al final. B iba por el suyo: golpe.', fin: 'Mira las marcas antes que la costumbre.' } },
    ],
  },
  {
    id: 'GE-06', doc: 'GL-04', grupo: 'n_glorietas', corto: 'Semáforo en el anillo', titulo: 'Ya estás dentro y tienes un semáforo en rojo', yo: 'A', dur: 40,
    glorieta: { carriles: 1, R0: 18 }, norma: 'RGC anexo I, 4.2.a; arts. 56.3 y 133.1', fuente: NOR,
    semGlorieta: [{ donde: 'anillo', brazo: ESTE, grados: G6, verde: V6 }, { donde: 'anillo', brazo: OESTE, grados: G6, verde: V6 }, { donde: 'entrada', brazo: ESTE, verde: V6E }, { donde: 'entrada', brazo: OESTE, verde: V6E }, { donde: 'entrada', brazo: SUR, verde: [[0, 6.6], V6[0]] }, { donde: 'entrada', brazo: NORTE, verde: [[0, 6.6], V6[0]] }],
    pintadas: [ESTE, OESTE].map(brazo => ({ que: 'linea', brazo, ancho: 0.4, pts: [18.3, 21.8].map(r => [r * Math.cos(G6 * Math.PI / 180), -r * Math.sin(G6 * Math.PI / 180)]) })),
    mirada: { t: 7.6, pista: 'Una línea y un rojo dentro del anillo', donde: { x: 18.6, y: -8.3 }, conflicto: 'B entra con su verde', falsas: ['Ya estás dentro: pasas tú', 'La salida, a dos pasos'], otros: ['B se salta su rojo', 'El de detrás te adelanta'] },
    variantes: [
      { n: 'Bien: se para en la línea de dentro', ok: true,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 26, interior: [{ ang: 90 - G6, verde: V6 }] }), B({ entra: ESTE, salidas: 2 }, { s0: 14, interior: [{ entrada: true, verde: V6E }] }), D({ entra: ESTE, salidas: 1 }, { s0: 4, interior: [{ entrada: true, verde: V6E }] })],
        textos: { inicio: 'Una glorieta con semáforos. Entras con el tuyo en verde.', 'A:rojoDentro': 'Antes de la siguiente entrada hay otra línea y otro semáforo, en rojo. A frena.', 'B:entra': 'B y D tienen verde y entran por delante de A.', 'A:pasaDentro': 'Verde para A. Sigue y sale.', fin: 'Con semáforo no cuenta quién estaba dentro. Cuenta la luz.' } },
      { n: 'Mal: «el de dentro pasa»', ok: false,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 26, atento: false, interior: [{ ang: 90 - G6, verde: V6, cede: false }] }), B({ entra: ESTE, salidas: 2 }, { s0: 14, atento: false, cede: false, interior: [{ entrada: true, verde: V6E }] }), D({ entra: ESTE, salidas: 1 }, { s0: 4, cede: false, interior: [{ entrada: true, verde: V6E }] })],
        textos: { inicio: 'Una glorieta con semáforos. Entras con el tuyo en verde.', 'A:pasaRojo': 'A ve la luz roja, pero cree que dentro manda él.', choque: 'Golpe. B había entrado con su verde.', fin: 'La regla de las glorietas vale cuando no hay semáforo que diga otra cosa.' } },
    ],
  },
  {
    id: 'GE-07', doc: 'GL-07', grupo: 'n_glorietas', corto: 'El camión te tapa', titulo: 'El camión de al lado arranca y no te deja ver la glorieta', yo: 'A', dur: 40, camaraHacia: 140,
    glorieta: DOBLE, norma: 'RGC arts. 56.5, 58.1 y 57.1.c; señal R-1', fuente: 'Norma y prudencia',
    mirada: { t: 4.4, pista: 'Por detrás del camión puede venir alguien', donde: 'K', conflicto: 'Una moto, tapada por el camión', falsas: ['K arranca: está libre', 'La salida este, vacía'], otros: ['El camión da marcha atrás', 'Un peatón que baja del camión'] },
    variantes: [
      { n: 'Bien: hace su propia comprobación', ok: true,
        actores: [A({ entra: SUR, cEnt: 1, anillo: 1, salidas: 1, cSal: 1 }, { ...A7, paraEn: [{ s: 67.5, hasta: 8.6 }] }), CAMION7, M7],
        textos: { inicio: 'Estás en el ceda. A tu izquierda, un camión te tapa el anillo.', 'K:arranca': 'El camión avanza. A no lo usa de escudo: sigue sin ver.', 'M:pasa': 'Detrás del camión venía una moto.', 'A:entra': 'Ahora A sí ve el anillo libre, y entra.', fin: 'Que el de al lado arranque no significa que haya hueco para ti.' } },
      { n: 'Mal: entra protegido por el camión', ok: false,
        actores: [A({ entra: SUR, cEnt: 1, anillo: 1, salidas: 1, cSal: 1 }, { ...A7, cede: false, atento: false, paraEn: [{ s: 67.5, hasta: 6 }] }), CAMION7, M7],
        textos: { inicio: 'Estás en el ceda. A tu izquierda, un camión te tapa el anillo.', 'K:arranca': 'El camión avanza y A sale a la vez, tapado por él.', choque: 'Golpe a la moto, que iba por el carril de fuera.', fin: 'Si no ves, no entras. Espera a que el camión se quite o avance lo justo para mirar.' } },
    ],
  },
  {
    id: 'GE-08', doc: 'GL-09', grupo: 'n_glorietas', corto: 'La derecha va aparte', titulo: 'Un ramal evita la glorieta y acaba en un ceda', yo: 'A', dur: 40, urbana: false,
    glorieta: { carriles: 1, ramal: SUR }, norma: 'RGC arts. 56.5 y 58.1; señal R-1', fuente: NOR,
    mirada: { t: 6, pista: 'Un ceda al final, donde se juntan', donde: { x: 24.8, y: -8.9 }, conflicto: 'B sale de la glorieta hacia tu carril', falsas: ['C, que sigue dando la vuelta', 'La entrada norte, vacía'], otros: ['B da otra vuelta a la glorieta', 'Un peatón cruza en la salida'] },
    variantes: [
      { n: 'Bien: cede donde se juntan', ok: true,
        actores: [A(RAMAL8, { s0: 40, atraviesa: true, cede: false, vel: { llega: 45, anillo: 32, sale: 45 }, interior: [{ en: CEDA8, a: ['B'], hueco: 2.5 }] }), B({ entra: OESTE, salidas: 2 }, { s0: 33, atento: false }), C({ entra: OESTE, salidas: 3 }, { s0: 49 })],
        textos: { inicio: 'Para ir a la derecha hay un ramal aparte: no pisas la glorieta.', 'A:cedeDentro': 'Pero acaba en un ceda. Se mira a los que salen, no a los que dan la vuelta.', 'B:fuera': 'B sale hacia la misma carretera. Pasa él.', 'A:pasaDentro': 'Hueco detrás de B. A se incorpora.', fin: 'Ahorrarte la glorieta no te ahorra el ceda.' } },
      { n: 'Mal: solo mira el anillo', ok: false, espera: 'choque',
        actores: [A(RAMAL8, { s0: 40, atraviesa: true, cede: false, atento: false, vel: { llega: 45, anillo: 32, sale: 45 }, interior: [{ en: CEDA8, cede: false }], avisos: [{ t: 5, suceso: 'mira' }] }), B({ entra: OESTE, salidas: 2 }, { s0: 33, atento: false }), C({ entra: OESTE, salidas: 3 }, { s0: 49 })],
        textos: { inicio: 'Para ir a la derecha hay un ramal aparte: no pisas la glorieta.', 'A:mira': 'A ve que C sigue dando la vuelta y se queda tranquilo.', 'A:pasaDentro': 'No ha visto el ceda, ni a B, que sale hacia su carril.', choque: 'Golpe donde se juntan los dos.', fin: 'Busca dónde acaba tu ramal: ahí está el conflicto.' } },
    ],
  },
];
