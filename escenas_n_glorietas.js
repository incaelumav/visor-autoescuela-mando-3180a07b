// escenas_n_glorietas.js — «Glorietas especiales» (GE-01…). Casos nuevos del 28/12/2026. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Turboglorieta, glorieta partida y líneas de dentro del anillo (interior): glorietas_especiales.js. Semáforos (semGlorieta): piezas_n_glorietas.js.
// Quien cruza el centro (avenida o tranvía) lleva atraviesa: true y un recorrido recto (cruza).
import { carrilTurbo } from './glorietas_especiales.js?v=b1ab9f6d64';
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

export const ESCENAS_N_GLORIETAS = [
  {
    id: 'GE-01', doc: 'GL-01', grupo: 'n_glorietas', corto: 'La turboglorieta', titulo: 'Turboglorieta: tu carril se convierte en salida', yo: 'A', dur: 60, urbana: false,
    glorieta: TURBO, norma: 'RGC anexo I, marca M-5.7 (selección de carril) y marcas continuas M-2.1; arts. 74.2 y 57.1.c', fuente: 'Norma e interpretación',
    mirada: { t: 13, pista: 'El separador y el pico delante de la salida', donde: { x: -21, y: 0 }, conflicto: 'B gira por el otro lado del bordillo', falsas: ['El panel de flechas del centro', 'La entrada norte, vacía'] },
    variantes: [
      { n: 'Bien: sale por donde lleva el carril', ok: true,
        actores: [A({ ...izqS, salidas: 3 }, { s0: 22, avisos: [{ t: 9, suceso: 'pierde' }] }), B({ ...izqE, salidas: 3 }, { s0: 4, vel: { anillo: 18 } })],
        textos: { inicio: 'Turboglorieta: cada carril lleva a sus salidas y un bordillo los separa. Quieres salir por la segunda.', 'A:pierde': 'Se te pasa la segunda. Tu carril ya solo va a la siguiente.', 'A:sale': 'A sale por ella, avisando, y buscará cómo volver.', fin: 'En una glorieta normal darías otra vuelta. Aquí no se puede: el carril se elige antes de entrar.' } },
      { n: 'Mal: quiere dar otra vuelta', ok: false,
        actores: [A({ ...izqS, salidas: 4, cambios: [...izqS.cambios, { en: 262, a: 1.05, dur: 34, cede: false }] }, { s0: 22, atento: false, avisos: [{ t: 9, suceso: 'pierde' }] }), B({ ...izqE, salidas: 3 }, { s0: 4, vel: { anillo: 18 } })],
        textos: { inicio: 'Turboglorieta: cada carril lleva a sus salidas y un bordillo los separa. Quieres salir por la segunda.', 'A:pierde': 'Se te pasa la segunda. Tu carril ya solo va a la siguiente.', 'A:cambia2': 'A quiere seguir girando y se sube al separador.', choque: 'Golpe. Al otro lado del bordillo iba B.', fin: 'El separador no se cruza. Equivocarse de salida cuesta unos minutos; esto, mucho más.' } },
    ],
  },
  {
    id: 'GE-02', doc: 'GL-02', grupo: 'n_glorietas', corto: 'La glorieta partida', titulo: 'Una avenida cruza la isleta: antes de ella tienes un ceda', yo: 'A', dur: 50, urbana: true,
    glorieta: PARTIDA, norma: 'RGC arts. 56.5 y 58.1; señal R-1. Glorieta partida: definición 79 del anexo de la Ley de Tráfico (RD 1428/2003, disp. final 1.ª)', fuente: NOR, senales: [{ tipo: 'R-3', q: ESTE, d: 24 }, { tipo: 'R-3', q: OESTE, d: 24 }, { tipo: 'R-301', texto: '30', q: SUR, d: 30 }],
    mirada: { t: 7.2, pista: 'Un ceda dentro y la avenida que cruza', donde: { x: 22, y: -10 }, conflicto: 'B y C no van a frenar', falsas: ['Ya estás dentro: pasas tú', 'La entrada norte, vacía'] },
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
    mirada: { t: 4.6, pista: 'B avisa, pero sus ruedas siguen el anillo', donde: 'B', conflicto: 'B te cruza por delante', falsas: ['El intermitente de B: sale seguro', 'La salida sur, vacía'] },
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
    mirada: { t: 7.4, pista: 'Tu semáforo, dentro del anillo, sigue en rojo', donde: { x: 20, y: -9.5 }, conflicto: 'El tranvía sale de la isleta', falsas: ['B ha arrancado: es verde para todos', 'La catenaria'] },
    variantes: [
      { n: 'Bien: espera en su línea', ok: true,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 26, interior: [{ ang: 'linea', verde: V_TRAM }] }), B({ entra: ESTE, salidas: 1 }, { s0: 22, atento: false, interior: [{ entrada: true, verde: V_ESTE }] }), T(cruza(-1.75, true), { ...recto, vel: igual(25), s0: 50 })],
        textos: { inicio: 'Una vía de tranvía cruza la glorieta por el centro. Ya vas por el anillo.', 'A:rojoDentro': 'Antes de la vía hay una línea y un semáforo en rojo. A frena.', 'B:entra': 'B arranca: su semáforo es otro y él no cruza la vía.', 'T:sale': 'El tranvía cruza entero. Por eso estaba A en rojo.', 'A:pasaDentro': 'Verde, vía libre y sitio al otro lado. A cruza de una vez.', fin: 'Cada línea tiene su semáforo. Estar dentro no te libra del tuyo.' } },
      { n: 'Mal: sale con los demás', ok: false,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 26, atento: false, interior: [{ ang: 'linea', verde: [[8.4, 60]] }] }), B({ entra: ESTE, salidas: 1 }, { s0: 22, atento: false, interior: [{ entrada: true, verde: V_ESTE }] }), T(cruza(-1.75, true), { ...recto, vel: igual(25), s0: 50 })],
        textos: { inicio: 'Una vía de tranvía cruza la glorieta por el centro. Ya vas por el anillo.', 'B:entra': 'B arranca. A no mira qué semáforo es el suyo y sale también.', choque: 'Golpe con el tranvía, que no puede ni esquivar ni parar en seco.', fin: 'Que se muevan otros coches no dice nada de tu fase. Mira tu línea.' } },
    ],
  },
];
