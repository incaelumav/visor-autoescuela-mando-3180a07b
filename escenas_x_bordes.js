// escenas_x_bordes.js — «Vallas, medianas y bordes» (BO-01…BO-12), encargo del 28/12/2026. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Artículos leídos el 28/12/2026 en el Reglamento General de Circulación consolidado (BOE-A-2003-23514). Los textos son propios. Lo que se hunde cada valla y lo que
// pierde cada coche lo calcula barreras.js con valores ORIENTATIVOS: no son los de ningún ensayo ni los de un golpe concreto.
// Cómo se piden las vallas y el coche llevado «a mano» desde que pierde el control: cabecera de barreras.js. carteles: piezas_x_bordes.js.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const car = (id, color, x) => ({ id, nombre: id === 'A' ? 'A (tú)' : id, tipo: 'turismo', color, ...x });
const A = x => car('A', AZUL, x), B = x => car('B', ROJO, x), C = x => car('C', VERDE, x);
const marca = (cuando, suceso, que = null) => ({ cuando, haz: 'luces', que, suceso });
const g = { grupo: 'x_bordes', yo: 'A' };
export const GRUPOS_X_BORDES = [{ id: 'x_bordes', nombre: 'Vallas, medianas y bordes' }];

// ----- BO-02: la explanada con tres vallas -----
const PISTA = { clase: 'estrecha', vista: 120, encuadre: 34, senalVmax: false, sinBionda: true, sinPlantas: [[-100, 100, -40, 50]], bordes: [{ tipo: 'losa', u0: -84, u1: 84, der0: -34, der1: 46, rayas: [[8.4], [-2.6], [-13.6], [18, 0.1]] }] };
const LARGO = [-11, 62], VALLAS = () => [{ id: 'V1', tipo: 'simple', u0: LARGO[0], u1: LARGO[1], der: 14, cara: 1 }, { id: 'V2', tipo: 'doble', u0: LARGO[0], u1: LARGO[1], der: 3, cara: 1 }, { id: 'V3', tipo: 'triple', u0: LARGO[0], u1: LARGO[1], der: -8, cara: 1 }];
const TRES = [['A', AZUL, 14], ['B', NARANJA, 3], ['C', VERDE, -8]];
// los tres a la vez, con la misma velocidad y el mismo ángulo: tocan en u = 0 en el segundo 1,6
const golpe = (v, ang, freno) => TRES.map(([id, color, d], i) => { const t = 1.6, m = v / 3.6 * t, a = ang * Math.PI / 180; return car(id, color, { nombre: id, u: -m - 14 * i, carril: 1, v, vel: v, modelo: 'megane2', aMano: { cuando: { t: 0 }, pos: { u: -2 - m * Math.cos(a), der: d - 1.55 - m * Math.sin(a), ang, v }, pasos: [{ cuando: { toca: 0.45 }, va: { der: d - 2.6, mira: 1.6 }, freno, suceso: 'frena' }] } }); });

// ----- las demás vías -----
const ruedaIzq = 0.77;      // de la mitad del coche a la rueda, en metros
const CURVA = { clase: 'convencional', vmax: 90, vista: 170, encuadre: 38, linea: [[Infinity, 'continua']], curva: { u0: -50, u1: 130, radio: 240, lado: 'izq', clot: 30 }, sinBionda: true };
const MEDIANA = { clase: 'autovia', vista: 170, encuadre: 40, mediana: 2.6, arcenIzq: 1, sinBionda: true, sinSenales: [] };
const CALLE = { clase: 'calle', carriles: 1, w: 3.7, vista: 62, encuadre: 22, vmax: 30, linea: [[-6, 'continua'], [30, 'ninguna'], [Infinity, 'discontinua']] };
const ovalo = (u0, u1, r, n = 7) => { const P = []; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + Math.PI * i / n; P.push([u0 + r + r * Math.cos(a), r * Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; P.push([u1 - r + r * Math.cos(a), r * Math.sin(a)]); } return P; };
const CAMPO = { clase: 'convencional', vmax: 90, w: 3.4, arcen: 0.5, vista: 150, encuadre: 34, linea: [[Infinity, 'discontinua']], hueco: { u0: -80, u1: 110, s: 1, fuera: 30 }, bordes: [{ tipo: 'cuneta', u0: -80, u1: 110, lado: 1, fuera: 0.9, ancho: 2.6, hondo: 0.75 }], sinPlantas: [[-110, 140, -40, 0]] };
const RECTA = { clase: 'convencional', vmax: 90, vista: 150, encuadre: 34, sinBionda: true, linea: [[Infinity, 'discontinua']], sinPlantas: [[-60, 90, -16, 0]] };
const SALIDA = { clase: 'autovia', vista: 170, encuadre: 45, deceleracion: { u0: -150, u1: -40, cuna: 60 }, sinBionda: true };
const LADERA = { clase: 'convencional', vmax: 80, w: 3.4, arcen: 0.6, vista: 150, encuadre: 40, linea: [[Infinity, 'continua']], curva: { u0: -30, u1: 110, radio: 125, lado: 'izq', clot: 26 }, sinBionda: true, hueco: { u0: -70, u1: 130, s: 1, fuera: 62 }, bordes: [{ tipo: 'talud', u0: -70, u1: 130, lado: 1, fuera: 0.9, alto: 5, pend: 0.6 }], sinPlantas: [[-110, 170, -64, 0]] };
const ZANJA = { u0: 6, u1: 21, der0: 3.95, der1: 5.65 };
const OBRA = { clase: 'calle', carriles: [2, 1], vmax: 30, vista: 62, encuadre: 22, bordes: [{ tipo: 'zanja', ...ZANJA, hondo: 1, monton: false }], separa: [[-10, 'discontinua'], [40, 'continua'], [Infinity, 'discontinua']] };
const ALTO = { clase: 'autovia', vista: 150, encuadre: 42, hondo: { u0: -300, u1: 66, H: 17, trans: 70 }, sinBionda: true, sinPlantas: [[-304, 70, -15, 15]] };
const MURO = { clase: 'convencional', vmax: 50, w: 3.1, arcen: 0.15, vista: 120, encuadre: 30, linea: [[Infinity, 'continua']], sinBionda: true, sinPlantas: [[-90, 120, -12, 0]] };
const MOTO = { clase: 'convencional', vmax: 90, vista: 130, encuadre: 32, curva: { u0: -30, u1: 90, radio: 60, lado: 'izq', clot: 28 }, sinBionda: true, sinSenales: ['P-13a', 'P-13b'], senales: [{ tipo: 'P-13b', u: -96, s: 1, panel: 'S-7', textoPanel: '50' }, { tipo: 'P-13a', u: 170, s: -1, panel: 'S-7', textoPanel: '50' }] };
const motoA = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'moto', color: AZUL, ...x });
const cae = tope => [motoA({ u: -124, v: 80, vel: 80, atento: false, saleVia: { u: 8, lado: 'der' }, pierde: 'caida', tope, plan: [marca({ t: 1.2 }, 'niCaso'), marca({ u: -26 }, 'tarde')] })];
const T5 = { inicio: 'Carretera sin apenas arcén. Al lado, una cuneta honda.', 'A:pisa': 'Un despiste: las dos ruedas de la derecha pisan la tierra.' };

export const ESCENAS_X_BORDES = [
  { id: 'BO-01', ...g, corto: 'La valla se dobla', titulo: 'Te apoyas en el quitamiedos: se dobla y te devuelve', via: CURVA, dur: 26, contencion: [{ id: 'valla', tipo: 'simple', u0: -80, u1: 150, lado: 1 }],
    mirada: { t: 2.2, pista: 'La carretera empieza a girar a la izquierda', donde: { u: 10, der: 0 }, conflicto: 'Si sigues recto, en dos segundos estás contra la valla', falsas: ['Los paneles de curva', 'El quitamiedos del otro lado'], otros: ['Puede venir un coche de frente por tu carril', 'La curva se cierra y habrá que frenar dentro'] },
    norma: 'RGC arts. 18.1 y 142.5 y anexo I, 3.2', fuente: 'Norma y técnica (valores orientativos)',
    variantes: [
      { n: 'Bien: sujetas el volante', ok: true, cola: 5, golpeDesde: 99,
        actores: [A({ u: -100, v: 90, vel: 90, aMano: { cuando: { u: -34 }, pasos: [{ gira: 0, vel: 90, suceso: 'despista' }, { cuando: { toca: 0.12 }, va: { der: 4.4, mira: 1.5 }, freno: 0.12, suceso: 'sujeta' }, { cuando: { suelta: 0.2 }, va: { der: 4.35, mira: 1.7 }, freno: 0.3, luces: 'emerg' }] } })],
        textos: { inicio: 'Una curva suave, a 90. Miras un momento la pantalla.', 'A:despista': 'La carretera gira y tú sigues recto.', 'A:toca': 'La chapa se hunde, los postes ceden y te frena.', 'A:suelta': 'Manos firmes, sin volantazo: sales casi en paralelo.', 'A:para': 'Frenas poco a poco y paras en el arcén.', fin: 'El quitamiedos cede para que el golpe sea más suave. Tú, volante firme y frenar con calma.' } },
      { n: 'Mal: volantazo al notar el roce', ok: false, espera: 'A:volantazo', cola: 5, golpeDesde: 99,
        actores: [A({ u: -100, v: 90, vel: 90, aMano: { cuando: { u: -34 }, pasos: [{ gira: 0, vel: 90, suceso: 'despista' }, { cuando: { toca: 0.3 }, va: { der: -4, mira: 0.6 }, rapido: true, suceso: 'volantazo' }, { cuando: { mas: 1.3 }, gira: -8, freno: 1, suceso: 'cruza' }] } }), C({ u: 305, sentido: -1, v: 80, vel: 80, plan: [{ cuando: { t: 4.8 }, haz: 'para', ya: true, dec: 5.5 }] })],
        textos: { inicio: 'Una curva suave, a 90. Miras un momento la pantalla.', 'A:despista': 'La carretera gira y tú sigues recto.', 'A:toca': 'La chapa se hunde y ya te estaba devolviendo.', 'A:volantazo': 'Del susto, volantazo a la izquierda.', 'A:cruza': 'El coche se cruza y se va al carril contrario.', fin: 'La valla ya había hecho su trabajo. El volantazo te lleva al carril contrario, que es mucho peor.' } },
    ] },
  { id: 'BO-02', ...g, corto: 'Uno, dos o tres tramos', titulo: 'La misma embestida contra una, dos y tres chapas', via: PISTA, dur: 14, contencion: VALLAS(), golpeDesde: 999,
    carteles: [{ u: 30, der: 10, txt: 'UNA CHAPA' }, { u: 30, der: -1, txt: 'DOS CHAPAS' }, { u: 30, der: -12, txt: 'TRES CHAPAS' }],
    mirada: { t: 1, pista: 'El ángulo con que va el coche hacia la valla', donde: 'A', conflicto: 'Cuanto más cruzado llegue, más fuerte es el golpe contra la chapa', falsas: ['El color de los coches', 'El letrero del suelo'], otros: ['El coche va a frenar antes de tocar', 'La valla de tres chapas se va a doblar más que las otras'] },
    norma: 'RGC art. 142.5 y anexo I, 3.2', fuente: 'Técnica (valores orientativos)', compara: { var: [0, 1, 2], titulos: ['Flojo: 50 km/h, 8°', 'Medio: 80 km/h, 15°', 'Fuerte: 120 km/h, 24°'], camara: 'junta' },
    variantes: [
      { n: 'Flojo: a 50 y casi en paralelo', ok: true, res: 'Ceden unos 5, 2 y 1 cm', actores: golpe(50, 8, 0.4), textos: { inicio: 'Tres coches iguales, a 50 y casi en paralelo. Una, dos y tres chapas.', 'A:toca': 'Se tocan a la vez.', 'A:suelta': 'Un roce: la chapa apenas se marca.', fin: 'Con poca velocidad y poco ángulo, da casi igual cuántas chapas haya. La valla devuelve el coche y ya está.' } },
      { n: 'Medio: a 80 y más cruzado', ok: true, res: 'Ceden unos 35, 25 y 15 cm', actores: golpe(80, 15, 0.45), textos: { inicio: 'Los mismos tres, a 80 y más cruzados.', 'A:toca': 'Ahora sí se dobla.', 'A:suelta': 'La de una chapa se hunde más y arrastra varios postes.', fin: 'Más ángulo es más golpe de frente contra la valla. Cuantas más chapas, menos se hunde, y más nota el golpe el coche.' } },
      { n: 'Fuerte: a 120 y muy cruzado', ok: false, espera: 'A:rebasa', res: 'La de una chapa no aguanta', actores: golpe(120, 24, 0.6), textos: { inicio: 'Los mismos tres, a 120 y muy cruzados.', 'A:rebasa': 'La de una chapa no puede con esto: el coche se la lleva por delante.', fin: 'La valla reduce el daño, no lo quita. Mandan la velocidad y el ángulo, no solo cuántas chapas tenga.' } },
    ] },
  { id: 'BO-03', ...g, corto: 'Mediana de hormigón', titulo: 'Rozas la mediana de hormigón en la autovía', via: MEDIANA, dur: 26, contencion: [{ id: 'muro', tipo: 'hormigon', u0: -250, u1: 330, der: 0.125, cara: -1 }],
    mirada: { t: 2.2, pista: 'La raya izquierda, cada vez más cerca del coche', donde: 'A', conflicto: 'El coche se va hacia la mediana de hormigón', falsas: ['El coche B, detrás y en el otro carril', 'Los coches del otro sentido'], otros: ['B va a cambiarse a tu carril', 'La autovía pierde un carril'] },
    norma: 'RGC arts. 18.1, 130.2 y anexo I, 3.2', fuente: 'Norma y técnica (valores orientativos)',
    variantes: [
      { n: 'Bien: lo sujetas y al arcén', ok: true, cola: 4, golpeDesde: 99,
        actores: [A({ u: -120, carril: 2, v: 110, vel: 110, aMano: { cuando: { t: 1.2 }, pasos: [{ gira: 0.55, vel: 110, suceso: 'despista' }, { cuando: { toca: 0.1 }, va: { der: 3.3, mira: 1.6 }, vel: 95 }, { cuando: { toca: 0.95 }, suceso: 'sujeta' }, { cuando: { suelta: 1.2 }, luces: 'der', vel: 85, suceso: 'avisa' }, { cuando: { mas: 1.4 }, va: { der: 9.9, mira: 2.1 }, vel: 70 }, { cuando: { mas: 2.6 }, freno: 0.35, luces: 'emerg' }] } }), B({ u: -175, carril: 1, v: 100, vel: 100, plan: [{ cuando: { t: 3.4 }, haz: 'vel', v: 70, suceso: 've' }, { cuando: { t: 9 }, haz: 'vel', v: 100 }] })],
        textos: { inicio: 'Autovía, carril izquierdo, a 110. Te vas unos centímetros hacia la mediana.', 'A:toca': 'El hormigón no se mueve: la rueda trepa un poco por la base.', 'A:sujeta': 'El muro te endereza. Volante firme y levantas el pie.', 'A:avisa': 'Miras, avisas y vas hacia el arcén derecho.', 'A:para': 'Parado en el arcén, con las luces de emergencia.', fin: 'Contra el hormigón lo que se rompe es tu coche. Aunque ande, para en el arcén y míralo.' } },
      { n: 'Mal: giras de golpe', ok: false, espera: 'A:volantazo', cola: 4.5, golpeDesde: 99,
        actores: [A({ u: -120, carril: 2, v: 110, vel: 110, aMano: { cuando: { t: 1.2 }, pasos: [{ gira: 0.55, vel: 110, suceso: 'despista' }, { cuando: { toca: 0.25 }, gira: -9, rapido: true, suceso: 'volantazo' }, { cuando: { mas: 0.45 }, gira: 0, freno: 1, suceso: 'cruza' }] } }), B({ u: -175, carril: 1, v: 100, vel: 100, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 6, suceso: 've' }] })],
        textos: { inicio: 'Autovía, carril izquierdo, a 110. Te vas unos centímetros hacia la mediana.', 'A:toca': 'El hormigón no se mueve: la rueda trepa un poco por la base.', 'A:volantazo': 'Te da miedo y giras de golpe a la derecha.', 'A:cruza': 'Las ruedas de atrás se van: ya no lo sujetas.', 'A:para': 'Atravesado en plena autovía. B ha podido frenar.', fin: 'El roce era lo de menos. A 110, un volantazo te deja cruzado delante de los demás.' } },
    ] },
  { id: 'BO-04', ...g, corto: 'Bordillo a cincuenta', titulo: 'La isleta del centro, a 30 y a 50', via: { ...CALLE, bordes: [{ tipo: 'bordillo', pts: ovalo(2, 24, 0.75), alto: 0.16 }] }, dur: 18, isleta: { u: 3.4, der: -0.15 },
    mirada: { t: 1.4, pista: 'La señal azul con la flecha, en el centro de la calle', donde: { u: 3, der: 0 }, conflicto: 'Ahí empieza una isleta: hay que dejarla a la izquierda', falsas: ['Las tiendas de la derecha', 'Los árboles de la acera'], otros: ['La calle se corta y hay que dar la vuelta', 'Solo se puede girar a la derecha'] },
    norma: 'RGC arts. 17.1, 18.1, 45 y 50.1.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: aflojas y la rodeas', ok: true, cola: 2,
        actores: [A({ u: -48, v: 30, vel: 30, plan: [{ cuando: { u: -30 }, haz: 'vel', v: 22, suceso: 've' }, { cuando: { u: -22 }, haz: 'carril', a: 1, orilla: 0.45, int: false, dur: 3, suceso: 'rodea' }, { cuando: { u: 28 }, haz: 'vel', v: 30, suceso: 'sigue' }] })],
        textos: { inicio: 'Calle de un carril por sentido: límite, 30. En el centro hay una isleta.', 'A:ve': 'La ves con tiempo y levantas el pie.', 'A:rodea': 'Un poco a la derecha y la dejas a tu izquierda.', 'A:sigue': 'Pasada la isleta, sigues.', fin: 'La isleta se rodea por la derecha. A 30 hay tiempo de verla y de colocarse.' } },
      { n: 'Mal: a 50 y mirando a otro lado', ok: false, espera: 'choque', cola: 4.5,
        actores: [A({ u: -48, v: 50, vel: 50, exceso: true, orilla: -0.55, atento: false, aMano: { cuando: { u: -16 }, pasos: [{ gira: 0, vel: 50 }, { cuando: { revienta: 0.35 }, freno: 0.75, suceso: 'frena' }] }, plan: [marca({ t: 0.9 }, 'corre')] })],
        textos: { inicio: 'La misma calle y la misma isleta.', 'A:corre': 'Vas a 50, pegado al centro y mirando un escaparate.', choque: 'La rueda da de lleno en el bordillo y revienta.', 'A:frena': 'Con una rueda reventada, el coche tira hacia ese lado.', fin: 'Un bordillo a 50 rompe la llanta, la rueda y a veces la dirección. A 30 lo habrías visto.' } },
    ] },
  { id: 'BO-05', ...g, corto: 'La cuneta', titulo: 'Dos ruedas en la tierra, con la cuneta al lado', via: CAMPO, dur: 24,
    mirada: { t: 2.6, pista: 'La raya del borde, ya casi bajo las ruedas', donde: 'A', conflicto: 'Las ruedas van a pisar la tierra, y al lado hay una cuneta', falsas: ['La raya discontinua del centro', 'Los árboles del otro lado'], otros: ['Puede salir un animal de la cuneta', 'La carretera se estrecha más adelante'] },
    norma: 'RGC arts. 18.1 y 45. Volver al asfalto: técnica', fuente: 'Técnica',
    variantes: [
      { n: 'Bien: sueltas gas y vuelves despacio', ok: true, cola: 3,
        actores: [A({ u: -115, v: 80, vel: 80, aMano: { cuando: { u: -78 }, pasos: [{ va: { der: 3.75, mira: 1.5 }, vel: 80, suceso: 'despista' }, { cuando: { u: -42 }, suceso: 'pisa' }, { cuando: { mas: 0.4 }, va: { der: 3.8, mira: 1.4 }, freno: 0.24, suceso: 'suelta2' }, { cuando: { v: 58 }, va: { der: 1.7, mira: 2.3 }, vel: 55, suceso: 'vuelve' }, { cuando: { mas: 2.6 }, vel: 70 }], hasta: 15 } })],
        textos: { ...T5, 'A:suelta2': 'Volante quieto y levantas el pie. Sin frenar de golpe.', 'A:vuelve': 'Ya más despacio, vuelves al asfalto poco a poco.', fin: 'En la tierra el coche agarra menos. Primero bajar la velocidad, luego volver con suavidad.' } },
      { n: 'Mal: volantazo para volver', ok: false, espera: 'A:volantazo', cola: 5,
        actores: [A({ u: -115, v: 80, vel: 80, aMano: { cuando: { u: -78 }, pasos: [{ va: { der: 3.75, mira: 1.5 }, vel: 80, suceso: 'despista' }, { cuando: { u: -42 }, suceso: 'pisa' }, { cuando: { mas: 0.35 }, gira: 12, rapido: true, suceso: 'volantazo' }, { cuando: { mas: 0.35 }, gira: -16, rapido: true, suceso: 'corrige' }, { cuando: { mas: 1.3 }, freno: 1 }] } })],
        textos: { ...T5, 'A:volantazo': 'Volantazo para volver al asfalto.', 'A:corrige': 'El coche se va demasiado y corriges al otro lado, también de golpe.', choque: 'Llega de lado a la cuneta y las ruedas se clavan.', 'A:vuelca': 'Y vuelca.', fin: 'Lo peligroso no era pisar la tierra: era el volantazo. De lado, la cuneta hace de tope y el coche vuelca.' } },
    ] },
  { id: 'BO-06', ...g, lado: 'D', corto: 'Punta de la valla', titulo: 'Donde empieza el quitamiedos: bien rematado y sin rematar', via: RECTA, dur: 20, golpeDesde: 0,
    mirada: { t: 2.6, pista: 'La punta de la valla, justo delante', donde: { u: 0, der: 5.6 }, conflicto: 'El coche se sale y va derecho a donde empieza el quitamiedos', falsas: ['Los hitos del borde', 'La raya del centro'], otros: ['El coche va a parar en el arcén', 'Viene alguien de frente'] },
    norma: 'RGC arts. 18.1 y 142.5 y anexo I, 3.2', fuente: 'Técnica (el remate obligatorio, sin confirmar)', compara: { var: [0, 1], titulos: ['Con remate que absorbe', 'Sin rematar'], mide: 'A:toca' },
    variantes: [
      { n: 'Bien rematada: la punta se come el golpe', ok: true, cola: 4, contencion: [{ id: 'valla', tipo: 'simple', u0: 0, u1: 96, lado: 1, extremos: ['absorbe', 'abatido'] }],
        actores: [A({ u: -80, v: 80, vel: 80, aMano: { cuando: { u: -52 }, pasos: [{ va: { der: 5.72, mira: 1.7 }, vel: 80, suceso: 'despista' }, { cuando: { toca: 0.15 }, freno: 0.6 }] } })],
        textos: { inicio: 'Vas a 80 y te vence el sueño. Delante empieza un quitamiedos.', 'A:despista': 'El coche se va a la derecha, derecho a la punta.', choque: 'El cabezal corre por la chapa, la va doblando y frena el coche.', fin: 'Este remate va gastando el golpe en varios metros. Aun así, el fallo fue conducir con sueño.' } },
      { n: 'Sin rematar: das contra el canto', ok: false, espera: 'choque', cola: 4, contencion: [{ id: 'valla', tipo: 'simple', u0: 0, u1: 96, lado: 1, extremos: ['corte', 'abatido'] }],
        actores: [A({ u: -80, v: 80, vel: 80, aMano: { cuando: { u: -52 }, pasos: [{ va: { der: 5.72, mira: 1.7 }, vel: 80, suceso: 'despista' }, { cuando: { toca: 0.15 }, freno: 0.6 }] } })],
        textos: { inicio: 'El mismo coche y el mismo sueño. Esta valla empieza de golpe, sin remate.', 'A:despista': 'El coche se va a la derecha, derecho a la punta.', choque: 'La punta apenas cede: el coche se para en poco más de un metro.', fin: 'El mismo golpe en muy pocos metros es mucho más fuerte. Con sueño se para a descansar, antes de llegar aquí.' } },
    ] },
  { id: 'BO-07', ...g, corto: 'Atenuador en la salida', titulo: 'Te pasas la salida, y en medio hay un atenuador', via: SALIDA, dur: 20, contencion: [{ id: 'cajones', tipo: 'atenuador', u: 66, der: 13.15, largo: 6, ancho: 1 }, { id: 'v1', tipo: 'simple', u0: 74, u1: 150, der: [12.75, 12.75], cara: 1, extremos: ['sigue', 'abatido'] }],
    mirada: { t: 3.4, pista: 'Los cajones amarillos entre la autovía y la salida', donde: { u: 66, der: 13.15 }, conflicto: 'Lo rayado acaba en un obstáculo: no es sitio para cambiar de idea', falsas: ['El coche B, detrás', 'La valla de la derecha'], otros: ['La salida está cortada por obras', 'El carril derecho se acaba'] },
    norma: 'RGC arts. 77 y 147 y anexo I, 3.2', fuente: 'Norma y técnica (valores orientativos)',
    variantes: [
      { n: 'Bien: sigues hasta la siguiente', ok: true, cola: 4,
        actores: [A({ u: -130, carril: 1, v: 100, vel: 100, plan: [marca({ u: -60 }, 've'), marca({ u: 0 }, 'sigue')] }), B({ u: -178, carril: 1, v: 95, vel: 95 })],
        textos: { inicio: 'Autovía. Esa era tu salida, y ya la tienes encima.', 'A:ve': 'Ya no da tiempo a cambiarse bien.', 'A:sigue': 'Sigues recto, sin frenar ni pisar lo rayado.', fin: 'Pasarse una salida solo cuesta unos minutos. Das la vuelta en la siguiente.' } },
      { n: 'Mal: cruzas lo rayado en el último segundo', ok: false, espera: 'choque', cola: 4.5,
        actores: [A({ u: -130, carril: 1, v: 100, vel: 100, aMano: { cuando: { u: -12 }, pasos: [{ va: { der: 14.2, mira: 1.5 }, vel: 100, suceso: 'cruza' }, { cuando: { mas: 1.35 }, va: { der: 12.6, mira: 0.9 }, freno: 0.3, suceso: 'duda' }, { cuando: { toca: 0.05 }, gira: 0, freno: 0.8 }] }, plan: [marca({ u: -60 }, 've')] }), B({ u: -178, carril: 1, v: 95, vel: 95, plan: [{ cuando: { t: 5.6 }, haz: 'vel', v: 70, suceso: 'frena' }] })],
        textos: { inicio: 'Autovía. Esa era tu salida, y ya la tienes encima.', 'A:ve': 'Ya no da tiempo a cambiarse bien.', 'A:cruza': 'Aun así, giras y cruzas lo rayado.', 'A:duda': 'Ni salida ni autovía: delante están los cajones amarillos.', choque: 'El atenuador se pliega cajón a cajón y te va frenando.', fin: 'Los cajones gastan el golpe en varios metros en vez de en uno. Lo rayado no se pisa: si te la pasas, a la siguiente.' } },
    ] },
  { id: 'BO-08', ...g, corto: 'Talud hacia abajo', titulo: 'Curva con caída y sin valla', via: LADERA, dur: 24,
    mirada: { t: 2.4, pista: 'La curva sin valla y el terreno que cae', donde: { u: 30, der: 6 }, conflicto: 'Si entras deprisa y te abres, no hay nada que te pare', falsas: ['Los árboles de la izquierda', 'La línea continua del centro'], otros: ['Puede haber piedras en la calzada', 'Puede venir alguien por tu carril'] },
    norma: 'RGC art. 45', fuente: 'Norma',
    variantes: [
      { n: 'Bien: aflojas antes de la curva', ok: true, cola: 2,
        actores: [A({ u: -135, v: 80, vel: 80, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 50, suceso: 'afloja' }, { cuando: { u: 60 }, haz: 'vel', v: 70, suceso: 'sigue' }] })],
        textos: { inicio: 'Curva a la izquierda. A la derecha el terreno cae y no hay valla.', 'A:afloja': 'Levantas el pie en la recta y entras ya despacio.', 'A:sigue': 'Con la curva casi hecha, aceleras suave.', fin: 'Que no haya valla no quiere decir que no haya caída. La velocidad se quita antes de la curva.' } },
      { n: 'Mal: entras a 90', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -135, v: 90, vel: 90, exceso: true, atento: false, aMano: { cuando: { u: -20 }, pasos: [{ va: { der: 2.4, mira: 0.9 }, vel: 90 }, { cuando: { u: 6 }, gira: 3, suceso: 'abre' }, { cuando: { mas: 0.7 }, gira: 16, freno: 0.9, suceso: 'sale' }] }, plan: [marca({ t: 1 }, 'niCaso')] })],
        textos: { inicio: 'Curva a la izquierda. A la derecha el terreno cae y no hay valla.', 'A:niCaso': 'A 90: «esta curva me la sé».', 'A:abre': 'No hay agarre para tanto y el coche se abre.', 'A:sale': 'Se sale por fuera, y ahí no hay nada que lo pare.', choque: 'Baja de lado por el talud y vuelca.', fin: 'Sin valla, lo único que te mantiene en la carretera es ir despacio. Antes de la curva, no dentro.' } },
    ] },
  { id: 'BO-09', ...g, corto: 'Zanja de obra en la calle', titulo: 'Una zanja abierta en el carril derecho', via: OBRA, dur: 24, ambiente: 'noche',
    mirada: { t: 4.5, pista: 'Los conos con luz ámbar y las balizas rojas', donde: { u: 2.6, der: 4.8 }, conflicto: 'Detrás de los conos hay una zanja abierta', falsas: ['El bordillo de la acera', 'Los escaparates'], otros: ['Hay un coche averiado detrás de los conos', 'El carril está recién pintado'] },
    norma: 'RGC arts. 60.2, 148 y 149', fuente: 'Norma',
    vial: [{ que: 'conos', pts: [[-26, 6.1], [-6, 3.55]], cada: 3.4, luz: true }, { que: 'conos', pts: [[-2, 3.5], [23, 3.5]], cada: 4.2, luz: true }, { que: 'conos', pts: [[25, 3.9], [31, 6]], cada: 3.2, luz: true }, { que: 'balizas', pts: [[2.6, 4.1], [2.6, 5.7]], cada: 0.8, color: 'rojo' }, { que: 'balizas', pts: [[23.4, 4.1], [23.4, 5.7]], cada: 0.8, color: 'rojo' }], senales: [],
    variantes: [
      { n: 'Bien: vas por donde marcan los conos', ok: true, cola: 2,
        actores: [A({ u: -64, carril: 1, v: 30, vel: 30, plan: [{ cuando: { t: 0.7 }, haz: 'carril', a: 2, avisa: 1.2, dur: 3, suceso: 've' }, { cuando: { u: -14 }, haz: 'vel', v: 18, suceso: 'despacio' }, { cuando: { u: 34 }, haz: 'carril', a: 1, dur: 3, suceso: 'pasada' }] })],
        textos: { inicio: 'De noche. El carril derecho está cortado con conos y luces ámbar.', 'A:ve': 'Avisas y te pasas al otro carril con tiempo.', 'A:despacio': 'Al lado de la obra, despacio.', 'A:pasada': 'Pasada la zanja, vuelves a la derecha.', fin: 'Los conos marcan por dónde se puede pasar. Detrás puede haber un hueco que no se ve.' } },
      { n: 'Mal: te metes entre dos conos', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -64, carril: 1, v: 30, vel: 30, plan: [{ cuando: { t: 0.7 }, haz: 'carril', a: 2, avisa: 1.2, dur: 3, suceso: 've' }, { cuando: { u: -14 }, haz: 'vel', v: 18 }], aMano: { cuando: { u: 0.5 }, pasos: [{ gira: -17, vel: 16, luces: 'der', suceso: 'mete' }, { cuando: { u: 7.2 }, gira: 4 }, { cuando: { cae: 0.12 }, freno: 0.9, gira: 0 }] } })],
        textos: { inicio: 'De noche. El carril derecho está cortado con conos y luces ámbar.', 'A:ve': 'Avisas y te pasas al otro carril.', 'A:mete': '«Paro aquí un segundo.» Te metes entre dos conos.', choque: 'La rueda cae en la zanja y el coche se queda apoyado en los bajos.', fin: 'Entre cono y cono cabe el coche, pero no se puede pasar. De noche la zanja no se ve.' } },
    ] },
  { id: 'BO-10', ...g, lado: 'I', corto: 'Pretil del puente', titulo: 'Te das contra el pretil de un puente', via: ALTO, dur: 34, viaducto: true, sinPretil: 1, contencion: [{ id: 'pretil', tipo: 'pretil', u0: -270, u1: 66, lado: 1, fuera: 0.1, extremos: ['sigue', 'sigue'] }],
    mirada: { t: 2, pista: 'El pretil, cada vez más cerca por la derecha', donde: 'A', conflicto: 'El coche se va contra el borde del puente', falsas: ['El coche B, detrás', 'La mediana'], otros: ['El puente se estrecha', 'B te va a adelantar por la derecha'] },
    norma: 'RGC art. 130, apartados 2 y 3, y anexo I, 3.2', fuente: 'Norma y técnica (valores orientativos)',
    variantes: [
      { n: 'Bien: sales del puente y paras', ok: true, cola: 4, golpeDesde: 99,
        actores: [A({ u: -195, carril: 1, v: 100, vel: 100, aMano: { cuando: { t: 1 }, pasos: [{ gira: -1.05, vel: 100, suceso: 'despista' }, { cuando: { toca: 0.12 }, va: { der: 10.5, mira: 1.7 }, vel: 62, luces: 'emerg' }, { cuando: { toca: 1 }, suceso: 'sujeta' }, { cuando: { u: 68 }, freno: 0.36, suceso: 'fuera2' }] } }), B({ u: -240, carril: 1, v: 95, vel: 95, plan: [{ cuando: { t: 3.4 }, haz: 'carril', a: 2, suceso: 'aparta' }] })],
        textos: { inicio: 'Autovía sobre un puente. Un despiste y te vas a la derecha.', 'A:toca': 'El pretil aguanta: cede muy poco y te devuelve.', 'A:sujeta': 'El coche anda: por el arcén, despacio y con las emergencias.', 'A:fuera2': 'Se acabó el puente: a la derecha ya hay suelo.', 'A:para': 'Paras aquí, donde se puede salir y alejarse.', fin: 'Si el coche anda, se saca del puente. Encima no hay sitio donde esperar a salvo.' } },
      { n: 'Mal: paras encima y sales por la derecha', ok: false, espera: 'A:baja', cola: 8, golpeDesde: 99, vacios: [{ de: 'A', desde: 'A:baja' }],
        actores: [A({ u: -195, carril: 1, v: 100, vel: 100, aMano: { cuando: { t: 1 }, pasos: [{ gira: -1.05, vel: 100, suceso: 'despista' }, { cuando: { toca: 0.12 }, va: { der: 10.35, mira: 1.7 }, freno: 0.42, luces: 'emerg', suceso: 'sujeta' }, { cuando: { para: 1 }, suceso: 'baja' }] } }), B({ u: -240, carril: 1, v: 95, vel: 95, plan: [{ cuando: { t: 3.4 }, haz: 'carril', a: 2, suceso: 'aparta' }] })],
        gente: [{ tras: 'A:baja', vel: 3.4, modelo: 'adulto3', color: 0x2f5f9a, chaleco: true, camino: [[-25, 11.45], [-26.5, 11.6], [-29.5, 11.66]], hacia: -Math.PI / 2 }],
        textos: { inicio: 'Autovía sobre un puente. Un despiste y te vas a la derecha.', 'A:toca': 'El pretil aguanta: cede muy poco y te devuelve.', 'A:para': 'El coche andaba, pero te paras encima del puente.', 'A:baja': 'Y sales por la derecha, como harías en otro sitio. Aquí, detrás del pretil, no hay suelo.', fin: 'Si el coche anda, sácalo del puente. Si no, no saltes el pretil: mira adónde sales antes de bajar.' } },
    ] },
  { id: 'BO-11', ...g, corto: 'Muro pegado al carril', titulo: 'Un muro al lado del carril, sin arcén', via: MURO, dur: 20, contencion: [{ id: 'pared', tipo: 'muro', u0: -75, u1: 105, lado: 1, fuera: 0.12, alto: 2.3 }],
    mirada: { t: 2.2, pista: 'El muro, pegado a la raya del borde', donde: { u: -40, der: 3.2 }, conflicto: 'No hay arcén: cualquier despiste acaba en el muro', falsas: ['La línea continua del centro', 'El campo de la izquierda'], otros: ['Puede salir alguien por encima del muro', 'El muro tapa un cruce'] },
    norma: 'RGC arts. 45 y 46.1.h', fuente: 'Norma y técnica (valores orientativos)',
    variantes: [
      { n: 'Bien: despacio y centrado', ok: true, cola: 2,
        actores: [A({ u: -110, v: 50, vel: 50, plan: [{ cuando: { t: 0.8 }, haz: 'vel', v: 38, suceso: 'afloja' }, { cuando: { u: 85 }, haz: 'vel', v: 50, suceso: 'sigue' }], orilla: -0.1 }), C({ u: 160, sentido: -1, v: 45, vel: 45 })],
        textos: { inicio: 'La carretera pasa pegada a un muro. No hay arcén.', 'A:afloja': 'Bajas la velocidad y vas por el centro de tu carril.', 'A:sigue': 'Se acaba el muro y recuperas.', fin: 'Sin arcén no hay sitio para corregir. Se corrige antes: más despacio y centrado.' } },
      { n: 'Mal: rozas y corriges de más', ok: false, espera: 'choque', cola: 4.5,
        actores: [A({ u: -110, v: 70, vel: 70, exceso: true, atento: false, aMano: { cuando: { u: -58 }, pasos: [{ gira: -0.6, vel: 70, suceso: 'arrima' }, { cuando: { toca: 0.35 }, va: { der: -0.5, mira: 0.5 }, rapido: true, suceso: 'corrige' }, { cuando: { mas: 1.1 }, gira: -12, rapido: true, suceso: 'vuelve' }, { cuando: { mas: 1.3 }, freno: 0.5 }] } })],
        textos: { inicio: 'La carretera pasa pegada a un muro. No hay arcén.', 'A:arrima': 'A 70 y arrimado: te vas acercando al muro.', 'A:toca': 'De refilón: raspa la chapa y casi no te frena.', 'A:corrige': 'Volantazo para separarte…', 'A:vuelve': '…y otro para no quedarte en el carril contrario.', choque: 'Vuelves cruzado: ahora el muro te para de golpe.', fin: 'De refilón, el muro solo raspa. De frente te quedas tú con todo el golpe. Lo que lo cambia es el volantazo.' } },
    ] },
  { id: 'BO-12', ...g, corto: 'La valla y el motorista', titulo: 'Un motorista resbala hasta la valla: con pantalla baja y sin ella', via: MOTO, dur: 20, lado: 'I', contencion: [{ id: 'valla', tipo: 'simple', u0: -60, u1: 120, lado: 1, fuera: 0.62 }],
    mirada: { t: 3, pista: 'La señal de curva con el panel de 50', donde: { u: -96, der: 6 }, conflicto: 'La curva es más cerrada de lo que parece: hay que frenar antes', falsas: ['La valla de la derecha', 'El campo de la izquierda'], otros: ['Hay gravilla en la calzada', 'Empieza un tramo de 50 obligatorio'] },
    norma: 'RGC art. 45 y anexo I, 3.2', fuente: 'Norma y técnica', compara: { var: [1, 2], titulos: ['Con pantalla baja', 'Sin pantalla'] },
    variantes: [
      { n: 'Bien: frena antes de inclinar', ok: true, cola: 1.5, contencion: [{ id: 'valla', tipo: 'simple', u0: -60, u1: 120, lado: 1, fuera: 0.62, pantalla: true }],
        actores: [motoA({ u: -124, v: 80, vel: 80, plan: [{ cuando: { t: 0.8 }, haz: 'vel', v: 45, suceso: 'frena' }, { cuando: { u: 62 }, haz: 'vel', v: 80, suceso: 'gas' }] })],
        textos: { inicio: 'En moto, a 80. La señal aconseja 50 en esta curva.', 'A:frena': 'Frenas en la recta, con la moto derecha.', 'A:gas': 'Se abre la curva: gas suave.', fin: 'Ninguna valla sustituye a entrar despacio. Frenar, antes; girar, después.' } },
      { n: 'Mal, y hay pantalla: resbala a lo largo', ok: false, espera: 'A:saleVia', cola: 4, contencion: [{ id: 'valla', tipo: 'simple', u0: -60, u1: 120, lado: 1, fuera: 0.62, pantalla: true }], actores: cae('pantalla'),
        textos: { inicio: 'En moto, a 80. La señal aconseja 50 en esta curva.', 'A:niCaso': 'Pasas la señal sin aflojar.', 'A:tarde': 'La curva se cierra.', 'A:saleVia': 'Frenas inclinado y la rueda se va.', choque: 'Resbaláis hasta la valla.', 'A:valla': 'Abajo hay una chapa lisa: el cuerpo sigue resbalando y se frena poco a poco.', fin: 'La pantalla baja tapa los postes. No evita la caída, pero quita lo peor.' } },
      { n: 'Mal, y sin pantalla: se cuela por debajo', ok: false, espera: 'A:saleVia', cola: 4, contencion: [{ id: 'valla', tipo: 'simple', u0: -60, u1: 120, lado: 1, fuera: 0.62 }], actores: cae('poste'),
        textos: { inicio: 'La misma curva y la misma caída. Aquí la valla no tiene pantalla.', 'A:niCaso': 'Pasas la señal sin aflojar.', 'A:tarde': 'La curva se cierra.', 'A:saleVia': 'Frenas inclinado y la rueda se va.', choque: 'Resbaláis hasta la valla.', 'A:valla': 'Por debajo de la chapa se cabe, y ahí están los postes.', fin: 'Contra un poste el cuerpo se para de golpe. Por eso en muchas curvas se ponen pantallas bajas.' } },
    ] },
];
