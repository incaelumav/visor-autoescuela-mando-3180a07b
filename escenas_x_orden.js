// escenas_x_orden.js — «Sirenas y gestos de los agentes» (encargo del 28/12/2026): SI-01 a SI-10, dejar paso a las sirenas; BZ-01 a BZ-10, señales con el brazo de quien
// conduce y gestos de los agentes. Casos de CASOS_propuestos_28dic.md (secciones 11 y 12), con cada artículo leído en el BOE consolidado (cambios de 2025 y del 1/10/2026).
// Lo que se ve y no traían las demás piezas (brazos, pañuelo, luz, silbato, moto, banderas, cámara que se acerca) lo pone piezas_x_orden.js: allí están los campos.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA. Las dudas, en LISTAS.md.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, CREMA = 0xd8c79a;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x }), otro = (id, color, nombre = id, tipo = 'turismo') => x => ({ id, nombre, tipo, color, ...x });
const B = otro('B', ROJO), C = otro('C', VERDE), D = otro('D', NARANJA), E = otro('E', GRIS), VIEJO = x => B({ nombre: 'B (coche antiguo)', modelo: 'corolla', color: CREMA, ...x });
const U = otro('U', BLANCO, 'Ambulancia', 'ambulancia'), G = otro('G', BLANCO, 'Policía', 'policia');
const BRAZO = { cam: [-3.7, 1.8, 1.75], mira: [0.3, 0.75, 1.08], ve: [0.05, 1.12, 1.18], cabe: 1.55 };      // la cámara, detrás y a la izquierda: se ve el brazo entero
const di = (t, suceso) => ({ t, suceso });      // para avisos: un texto en su segundo

const AUT = { clase: 'autovia', carriles: 2, vmax: 120, vista: 200, encuadre: 44 };
const TINTES = [GRIS, ROJO, BLANCO, VERDE, NARANJA, 0x5b6f8a];
const fila = (pref, carril, us, x) => us.map((u, i) => ({ id: pref + (i + 1), nombre: pref + (i + 1), tipo: 'turismo', color: TINTES[(i * 5 + pref.charCodeAt(0)) % 6], carril, u, ...x(i) }));
const orilla = (m, vel) => i => ({ vel, v: vel, plan: [{ cuando: { t: 0.5 + i * 0.35 }, haz: 'carril', orilla: m, int: false, cede: false, dur: 3 }] });
const junto = m => () => ({ orilla: m, v: 4, vel: 4 });
const semNS = t0 => ({ ciclo: [{ dur: 26, verde: [ESTE, OESTE] }, { dur: 24, verde: [NORTE, SUR] }], ambar: 3, despeje: 2, t0 });
const PRISA = { llega: 50, linea: 12, cruza: 30, giro: 18, sale: 50 };

const SIRENAS = [
  {
    id: 'SI-01', grupo: 'x_orden', corto: 'El pañuelo por la ventanilla', titulo: 'Un coche normal pita, lleva las emergencias y agita un pañuelo', yo: 'A', dur: 22,
    via: { clase: 'calle', carriles: 2, vmax: 50, vista: 130, encuadre: 36 }, norma: 'RGC arts. 70.1, 70.2 y 69', fuente: 'Norma',
    mirada: { t: 4.2, pista: 'Emergencias y un pañuelo por la ventanilla', donde: 'B', conflicto: 'B lleva una urgencia y necesita pasar', falsas: ['B tiene una avería', 'B celebra algo'] },
    avisaBrazo: [{ de: 'B', modelo: 'adulto5', color: 0x55606a, gestos: [{ t: 0.5, dur: 20, gesto: 'panuelo' }] }], suena: [{ de: 'B', t: 1.6, dur: 9, que: 'claxon' }], acerca: [{ a: 'B', t: 1.8, dur: 3.8, cam: [5.6, 3.4, 1.9], mira: [0.2, 0.5, 1.15], lupa: false }],
    variantes: [
      { n: 'Bien: le deja pasar', ok: true,
        actores: [A({ u: -52, carril: 2, v: 42, vel: 42, plan: [{ cuando: { t: 4.6 }, haz: 'carril', a: 1, dur: 2.8, suceso: 'aparta' }, { haz: 'vel', v: 34 }, { cuando: { pasa: 'B' }, haz: 'vel', v: 42, suceso: 'pasada' }] }), B({ modelo: 'peugeot_308', emerg: true, u: -100, carril: 2, v: 50, vel: 50, distancia: 1.2 }), C({ u: -14, carril: 1, v: 42, vel: 42 }), D({ sentido: -1, u: 60, carril: 1, v: 44, vel: 44 })],
        textos: { inicio: 'Avenida de dos carriles. Por detrás se oye un claxon a golpes.', 'A:aparta': 'Emergencias, claxon y un pañuelo: lleva una urgencia. A avisa y se pasa a la derecha.', 'A:pasada': 'B pasa sin tener que frenar.', fin: 'Un coche particular con una urgencia grave se anuncia así. Se le facilita el paso igual que a una ambulancia.' } },
      { n: 'Mal: «no es una ambulancia»', ok: false, res: 'B se queda encerrado', dur: 20, cola: 9,
        actores: [A({ u: -52, carril: 2, v: 42, vel: 42, plan: [{ cuando: { t: 4.6 }, haz: 'vel', v: 32, suceso: 'nada' }] }), B({ modelo: 'peugeot_308', emerg: true, u: -100, carril: 2, v: 50, vel: 50, distancia: 0.9, hueco0: 3 }), C({ u: -14, carril: 1, v: 42, vel: 34, plan: [{ cuando: { t: 5 }, haz: 'vel', v: 32 }] }), D({ sentido: -1, u: 60, carril: 1, v: 44, vel: 44 })],
        textos: { inicio: 'Avenida de dos carriles. Por detrás se oye un claxon a golpes.', 'A:nada': '«No lleva sirena, que espere». A sigue en el izquierdo y encima afloja.', 'B:alcanza': 'B se queda encerrado detrás. Son segundos que necesita alguien.', fin: 'La obligación de dejar paso es la misma. No te toca a ti decidir si la urgencia es de verdad: se lo preguntarán los agentes.' } },
    ],
  },
  {
    id: 'SI-02', grupo: 'x_orden', corto: 'Tú llevas al herido', titulo: 'Llevas a una persona muy grave y el semáforo está en rojo', yo: 'A', dur: 34,
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, semaforo: semNS(11.5) }, norma: 'RGC arts. 70.1 a 70.3', fuente: 'Norma', pasajero: { de: 'A' },
    mirada: { t: 2.6, pista: 'El semáforo, en rojo', donde: { x: 9, y: -9 }, conflicto: 'B cruza con su verde', falsas: ['El coche de delante, que se aparta', 'La acera, con gente'] },
    avisaBrazo: [{ de: 'A', modelo: 'adulto2', color: 0x7a4038, gestos: [{ t: 0.4, dur: 33, gesto: 'panuelo' }] }], suena: [{ de: 'A', t: 0.8, dur: 5.6, que: 'claxon' }], acerca: [{ a: 'A', t: 0.9, dur: 4, cam: [4.6, 3.3, 1.9], mira: [0, 0.4, 1.1] }],
    variantes: [
      { n: 'Bien: avisa y respeta el rojo', ok: true,
        actores: [A({ modelo: 'qashqai', emerg: true, ruta: { entra: SUR, cEnt: 0 }, dLin: 70, v0: 50, vel: { llega: 50 }, avisos: [di(1.2, 'avisa')] }), E({ ruta: { entra: SUR, cEnt: 0, lat: [[28, 0], [14, 3.2], [-60, 3.2]] }, dLin: 34, v0: 26, vel: { llega: 30, sale: 26, cruza: 24 } }), B({ ruta: { entra: ESTE }, dLin: 41 }), C({ ruta: { entra: OESTE }, dLin: 66 })],
        textos: { inicio: 'El 112 no puede llegar a tiempo y no hay otro medio: A lleva a una persona muy grave.', 'A:avisa': 'Claxon a golpes, emergencias y un pañuelo. Los demás le hacen sitio.', 'A:para': 'Semáforo en rojo: A se para. No es un vehículo prioritario.', 'A:entra': 'En verde, sigue. Los demás le facilitan el paso.', fin: 'Avisar sirve para que te dejen pasar, no para saltarte normas. Los agentes pueden pedirte que lo justifiques.' } },
      { n: 'Mal: pasa en rojo', ok: false, res: 'A y B se golpean',
        actores: [A({ modelo: 'qashqai', emerg: true, ruta: { entra: SUR, cEnt: 0 }, dLin: 70, v0: 50, vel: { llega: 50, cruza: 45 }, saltaRojo: true, atento: false, cede: false, avisos: [di(1.2, 'avisa')] }), E({ ruta: { entra: SUR, cEnt: 0, lat: [[28, 0], [14, 3.2], [-60, 3.2]] }, dLin: 34, v0: 26, vel: { llega: 30, sale: 26, cruza: 24 } }), B({ ruta: { entra: ESTE }, dLin: 41, reac: 1.4 }), C({ ruta: { entra: OESTE }, dLin: 66 })],
        textos: { inicio: 'El 112 no puede llegar a tiempo y no hay otro medio: A lleva a una persona muy grave.', 'A:avisa': 'Claxon a golpes, emergencias y un pañuelo. Los demás le hacen sitio.', 'A:pasaRojo': '«Es una urgencia». A pasa en rojo.', choque: 'B tenía verde. Ahora hay más heridos.', fin: 'Llevar a un herido no te da permiso para pasar en rojo ni para quitarle el paso a nadie.' } },
    ],
  },
  {
    id: 'SI-03', grupo: 'x_orden', corto: 'Sirena dentro de la glorieta', titulo: 'Estás dando la vuelta a la glorieta y llega una ambulancia', yo: 'A', dur: 24,
    glorieta: { carriles: 1, sal: 2, R0: 15 }, norma: 'RGC art. 69', fuente: 'Norma y prudencia',
    mirada: { t: 3.4, pista: 'Luces azules en el espejo', donde: 'U', conflicto: 'La ambulancia se queda detrás si te paras', falsas: ['Alguien entra por la derecha', 'La salida está cortada'] },
    suena: [{ de: 'U', t: 0.5, dur: 6, que: 'sirena', alto: 3.4 }],
    variantes: [
      { n: 'Bien: sale y se aparta', ok: true,
        actores: [A({ ruta: { entra: SUR, salidas: 2, cSal: 1 }, dLin: 10, s0: 48, ordenes: [{ en: 52, v: 22 }, { en: 66, v: 10 }], avisos: [di(1.6, 'oye')] }), U({ ruta: { entra: SUR, salidas: 2, cSal: 0 }, s0: 18, vel: { llega: 45, anillo: 28, sale: 50 }, cede: false })],
        textos: { inicio: 'A ya está dentro de la glorieta. Se oye una sirena y entra una ambulancia.', 'A:oye': 'A no se para en el anillo: sigue a su paso hasta la salida.', 'A:sale': 'Sale, se queda en el carril derecho y afloja.', 'U:fuera': 'La ambulancia pasa por el izquierdo.', fin: 'Dentro de la glorieta no hay sitio para que te adelanten. Lo que más ayuda es salir y apartarte fuera.' } },
      { n: 'Mal: se para en seco', ok: false, res: 'La ambulancia, bloqueada',
        actores: [A({ ruta: { entra: SUR, salidas: 2, cSal: 1 }, dLin: 10, s0: 48, paraEn: [{ ang: 95, hasta: 13 }], avisos: [di(1.6, 'oye')] }), U({ ruta: { entra: SUR, salidas: 2, cSal: 0 }, s0: 18, vel: { llega: 45, anillo: 28, sale: 50 }, cede: false })],
        textos: { inicio: 'A ya está dentro de la glorieta. Se oye una sirena y entra una ambulancia.', 'A:oye': 'A se pone nervioso y frena.', 'A:para': 'Se queda parado en el anillo. La ambulancia no tiene por dónde pasar.', fin: 'Pararse no siempre es facilitar el paso. Aquí tapona la glorieta entera.' } },
    ],
  },
  {
    id: 'SI-04', grupo: 'x_orden', corto: 'Sirena y vas a entrar', titulo: 'Tienes hueco para entrar en la glorieta, pero suena una sirena', yo: 'A', dur: 22,
    glorieta: { carriles: 1, R0: 15 }, norma: 'RGC arts. 69 y 57.1.c', fuente: 'Norma',
    mirada: { t: 3, pista: 'Una ambulancia que llega por la izquierda', donde: 'U', conflicto: 'La ambulancia entra y se cruza contigo', falsas: ['Hay hueco de sobra', 'La salida de la derecha, atascada'] },
    suena: [{ de: 'U', t: 0.4, dur: 7, que: 'sirena', alto: 3.4 }],
    variantes: [
      { n: 'Bien: espera fuera', ok: true,
        actores: [A({ ruta: { entra: SUR, salidas: 2 }, s0: 24, v0: 26, vel: { llega: 30 }, paraEn: [{ s: 47.5, hasta: 9.5 }], avisos: [di(1.8, 've')] }), U({ ruta: { entra: OESTE, salidas: 3 }, s0: 4, vel: { llega: 45, anillo: 30, sale: 50 }, cede: false })],
        textos: { inicio: 'A llega a la glorieta y no hay nadie dentro. Se oye una sirena.', 'A:ve': 'Por la izquierda viene una ambulancia. A tendría hueco, pero no entra.', 'A:para': 'Espera en la línea y le deja la glorieta libre.', 'A:entra': 'Ya ha pasado. A mira otra vez y entra.', fin: 'Fuera no estorbas. Dentro irías por delante de ella y a tu paso.' } },
      { n: 'Mal: entra deprisa', ok: false, res: 'La ambulancia frena detrás de A',
        actores: [A({ ruta: { entra: SUR, salidas: 2 }, s0: 24, v0: 26, vel: { llega: 30, anillo: 20 }, cede: false, atento: false, avisos: [di(1.8, 've')] }), U({ ruta: { entra: OESTE, salidas: 3 }, s0: 4, vel: { llega: 45, anillo: 30, sale: 50 }, cede: false })],
        textos: { inicio: 'A llega a la glorieta y no hay nadie dentro. Se oye una sirena.', 'A:ve': '«Me da tiempo, así no estorbo». A entra.', 'A:entra': 'Ahora va delante de la ambulancia, y dentro no hay sitio para pasar.', fin: 'Tener hueco no basta. Si viene una sirena, el hueco es para ella.' } },
    ],
  },
  {
    id: 'SI-05', grupo: 'x_orden', corto: 'Sirena en autovía que rueda', titulo: 'Autovía con tráfico fluido y una ambulancia por detrás', yo: 'A', dur: 20,
    via: { ...AUT, vista: 240 }, norma: 'RGC arts. 69, 31 y 32.1', fuente: 'Norma',
    mirada: { t: 2.6, pista: 'Luces azules en el espejo, por el carril izquierdo', donde: 'U', conflicto: 'La ambulancia te alcanza en el izquierdo', falsas: ['El camión se cambia de carril', 'Hay que abrir el pasillo del atasco'] },
    suena: [{ de: 'U', t: 0.8, dur: 8, que: 'sirena', alto: 3.4 }],
    variantes: [
      { n: 'Bien: al carril derecho', ok: true,
        actores: [A({ u: -190, carril: 2, v: 112, vel: 112, plan: [{ cuando: { t: 3 }, haz: 'carril', a: 1, dur: 3, suceso: 'aparta' }, { haz: 'vel', v: 86 }, { cuando: { pasa: 'U' }, haz: 'vel', v: 88, suceso: 'pasada' }] }), U({ u: -300, carril: 2, v: 140, vel: 140, exceso: true, urgencia: true }), C({ tipo: 'camion', nombre: 'Camión', color: BLANCO, u: -205, carril: 1, orilla: -0.35, v: 88, vel: 88 }), D({ u: 25, carril: 1, v: 100, vel: 100 }), E({ nombre: 'Averiado', tipo: 'furgo', u: 205, carril: 'arcen', orilla: 0.55, parado: true, averiado: true, v16: true })],
        textos: { inicio: 'El tráfico va fluido. A va por el izquierdo y por detrás se acerca una ambulancia.', 'A:aparta': 'A pone el derecho y pasa al carril derecho, sin frenazos.', 'A:pasada': 'La ambulancia sigue por el izquierdo sin tocar el freno.', fin: 'Si la autovía rueda, basta con cambiarse al carril derecho. El pasillo de emergencia es para cuando se va a paso de persona o parado.' } },
      { n: 'Mal: se tira al arcén', ok: false, res: 'A frena a fondo ante la furgoneta', cola: 7,
        actores: [A({ u: -190, carril: 2, v: 112, vel: 112, plan: [{ cuando: { t: 2.2 }, haz: 'carril', a: 'arcen', dur: 3, cede: false, suceso: 'arcen' }] }), U({ u: -300, carril: 2, v: 140, vel: 140, exceso: true }), C({ tipo: 'camion', nombre: 'Camión', color: BLANCO, u: -205, carril: 1, orilla: -0.35, v: 88, vel: 88 }), D({ u: 25, carril: 1, v: 100, vel: 100 }), E({ nombre: 'Averiado', tipo: 'furgo', u: 205, carril: 'arcen', orilla: 0.55, parado: true, averiado: true, v16: true })],
        textos: { inicio: 'El tráfico va fluido. A va por el izquierdo y por detrás se acerca una ambulancia.', 'A:arcen': 'A cruza los dos carriles y se mete en el arcén a más de 100.', 'A:frenazo': 'En el arcén hay una furgoneta averiada.', fin: 'El arcén no es un carril para apartarse: ahí hay averías y gente a pie. Con el carril derecho basta.' } },
      { n: 'Mal: frena en el izquierdo', ok: false, res: 'La ambulancia frena a fondo',
        actores: [A({ u: -190, carril: 2, v: 112, vel: 112, plan: [{ cuando: { t: 5 }, haz: 'frena', dec: 4.4, hasta: 45, suceso: 'frena' }, { haz: 'vel', v: 45 }] }), U({ u: -300, carril: 2, v: 140, vel: 140, exceso: true, distancia: 1.1 }), C({ tipo: 'camion', nombre: 'Camión', color: BLANCO, u: -205, carril: 1, orilla: -0.35, v: 88, vel: 88 }), D({ u: 25, carril: 1, v: 100, vel: 100 }), E({ nombre: 'Averiado', tipo: 'furgo', u: 205, carril: 'arcen', orilla: 0.55, parado: true, averiado: true, v16: true })],
        textos: { inicio: 'El tráfico va fluido. A va por el izquierdo y por detrás se acerca una ambulancia.', 'A:frena': 'A se asusta y frena donde está, en el carril izquierdo.', 'U:frenazo': 'La ambulancia tiene que frenar a fondo detrás.', fin: 'Primero se quita uno de en medio y luego, si hace falta, afloja. Frenar delante de ella es lo peor.' } },
    ],
  },
  {
    id: 'SI-06', grupo: 'x_orden', corto: 'Avenida atascada, no autovía', titulo: 'Ciudad, tres carriles parados y una ambulancia', yo: 'A', dur: 26,
    via: { clase: 'calle', carriles: 3, vmax: 50, vista: 90, encuadre: 30 }, norma: 'RGC arts. 69 y 32.1', fuente: 'Norma y prudencia',
    mirada: { t: 3.2, pista: 'Los de tu derecha dejan el hueco a ese lado', donde: 'R2', conflicto: 'La ambulancia pasará entre el derecho y el central', falsas: ['El hueco va siempre junto al izquierdo', 'El izquierdo se queda vacío'] },
    suena: [{ de: 'U', t: 0.5, dur: 9, que: 'sirena', alto: 3.4 }],
    variantes: [
      { n: 'Bien: se aparta con los demás', ok: true,
        actores: [...fila('I', 3, [40, 25, 10, -5, -20, -35], orilla(-0.35, 5)), ...fila('N', 2, [45, 30, 0, -15, -30], orilla(-0.8, 5)), A({ u: 15, carril: 2, v: 5, vel: 5, plan: [{ cuando: { t: 3.4 }, haz: 'carril', orilla: -0.8, int: false, cede: false, dur: 3, suceso: 'orilla' }] }), ...fila('R', 1, [42, 27, 12, -3, -18, -33], orilla(0.85, 5)), U({ u: -100, carril: 1.5, v: 40, vel: 40, plan: [{ cuando: { delante: ['A', 5] }, haz: 'luces', suceso: 'pasa' }] })],
        textos: { inicio: 'Avenida de tres carriles, casi parada. Se oye una sirena detrás.', 'A:orilla': 'El carril derecho se ha pegado a la acera. A, en el central, se arrima a la izquierda como los demás.', 'U:pasa': 'Queda un hueco entre el derecho y el central, y la ambulancia pasa.', fin: 'En la ciudad no hay un sitio fijo para el hueco. Mira por dónde se está abriendo y ayuda a abrirlo.' } },
      { n: 'Mal: aplica la norma de autovía', ok: false, res: 'A tapa el hueco',
        actores: [...fila('I', 3, [40, 25, 10, -5, -20, -35], orilla(-0.35, 5)), ...fila('N', 2, [45, 30, 0, -15, -30], orilla(-0.8, 5)), A({ u: 15, carril: 2, v: 5, vel: 5, plan: [{ cuando: { t: 3.4 }, haz: 'carril', orilla: 1.3, int: false, cede: false, dur: 3, suceso: 'orilla' }, { cuando: { tras: 'A:orilla', mas: 11 }, haz: 'carril', orilla: -0.8, int: false, cede: false, dur: 3, suceso: 'corrige' }] }), ...fila('R', 1, [42, 27, 12, -3, -18, -33], orilla(0.85, 5)), U({ u: -100, carril: 1.5, v: 40, vel: 40, hueco0: 3, avisos: [di(10.5, 'atascada')] })],
        textos: { inicio: 'Avenida de tres carriles, casi parada. Se oye una sirena detrás.', 'A:orilla': '«Con tres carriles, el central va a la derecha». A se mete justo en el hueco que estaban abriendo.', 'U:atascada': 'La ambulancia se queda detrás de A.', 'A:corrige': 'A rectifica, tarde.', fin: 'El carril de emergencia con sitio fijo es de autopistas y autovías. En la calle, cada uno se aparta según el hueco que haya.' } },
    ],
  },
  {
    id: 'SI-07', grupo: 'x_orden', corto: 'Oyes la sirena y no la ves', titulo: 'Llegas a un cruce, suena una sirena y no sabes de dónde viene', yo: 'A', dur: 24,
    cruce: { forma: 'cruz', carriles: 1, senal: ['ceda', '', 'ceda', ''] }, norma: 'RGC arts. 69 y 45', fuente: 'Norma y prudencia',
    mirada: { t: 3, pista: 'La calle de la izquierda, tapada por los edificios', donde: { x: -9, y: 6 }, conflicto: 'La ambulancia sale por la izquierda', falsas: ['Tienes preferencia: nadie va a salir', 'La sirena se está alejando'] },
    suena: [{ de: 'A', t: 0.8, dur: 4.6, que: 'sirena' }],
    variantes: [
      { n: 'Bien: no entra hasta verla', ok: true, cabeza2: [{ de: 'A', t: 2.6, dur: 1.5, giro: 48 }, { de: 'A', t: 4.2, dur: 1.4, giro: -42 }, { de: 'A', t: 5.7, dur: 2.4, giro: 50 }],
        actores: [A({ ruta: { entra: SUR }, dLin: 46, paraEn: [{ dLin: 0.6, hasta: 9.5 }], avisos: [di(1.4, 'oye')] }), U({ ruta: { entra: OESTE }, dLin: 98, vel: PRISA }), B({ ruta: { entra: NORTE }, dLin: 74 })],
        textos: { inicio: 'A va por la calle con preferencia. Suena una sirena, pero no se ve de dónde viene.', 'A:oye': 'A baja la velocidad, mira los espejos y las dos calles.', 'A:para': 'No la ha localizado, así que no entra en el cruce.', 'U:entra': 'Venía por la izquierda, tapada por los edificios.', 'A:entra': 'Ya ha pasado y no suena otra. A sigue.', fin: 'Si la oyes y no la ves, cuenta con que sale por donde peor te viene. Espera antes del cruce, nunca dentro.' } },
      { n: 'Mal: se para en medio', ok: false, res: 'A tapa el cruce a la ambulancia', dur: 22,
        actores: [A({ ruta: { entra: SUR }, dLin: 46, oye: false, paraEn: [{ dLin: -5, desde: 3.4, hasta: 17 }], avisos: [di(1.4, 'oye')] }), U({ ruta: { entra: OESTE }, dLin: 98, vel: PRISA }), B({ ruta: { entra: NORTE }, dLin: 74 })],
        textos: { inicio: 'A va por la calle con preferencia. Suena una sirena, pero no se ve de dónde viene.', 'A:oye': 'A la oye y sigue a su velocidad, buscándola.', 'A:para': 'La ve cuando ya está dentro, y se queda clavado en medio.', 'U:noEntra': 'La ambulancia no puede pasar.', fin: 'O te paras antes de entrar o terminas de cruzar. En medio del cruce es donde más estorbas.' } },
    ],
  },
  {
    id: 'SI-08', grupo: 'x_orden', corto: 'Se cuelan por el pasillo', titulo: 'Ha pasado la ambulancia y otros aprovechan el pasillo', yo: 'A', dur: 30,
    via: { ...AUT, vista: 130, encuadre: 40 }, norma: 'RGC arts. 32.1 y 83.2', fuente: 'Norma',
    mirada: { t: 7.6, pista: 'Una moto que se cuela por el pasillo', donde: 'M', conflicto: 'Detrás puede venir otro vehículo de emergencia', falsas: ['El pasillo ya no hace falta', 'La retención se ha acabado'] },
    suena: [{ de: 'K', t: 8, dur: 9, que: 'sirena', alto: 4 }],
    variantes: [
      { n: 'Bien: deja el pasillo abierto', ok: true,
        actores: [...fila('I', 2, [58, 40, 22, -14, -32], junto(-0.9)), A({ u: 4, carril: 2, orilla: -0.9, v: 4, vel: 4, plan: [{ cuando: { tras: 'M:cuela', mas: 1.2 }, haz: 'vel', v: 4, suceso: 'sigue' }] }), ...fila('R', 1, [66, 48, 30, 12, -6, -24, -42], junto(0.8)), U({ u: -62, carril: 1.5, v: 50, vel: 50 }), { id: 'M', nombre: 'Moto', tipo: 'moto', color: 0x2b2d33, u: -112, carril: 1.5, v: 42, vel: 42, plan: [{ cuando: { t: 6 }, haz: 'vel', v: 42, suceso: 'cuela' }] }, { id: 'K', nombre: 'Bomberos', tipo: 'bomberos', color: ROJO, u: -200, carril: 1.5, v: 46, vel: 46, plan: [{ cuando: { delante: ['A', 6] }, haz: 'luces', suceso: 'pasa' }] }],
        textos: { inicio: 'Retención en la autovía, con el pasillo abierto. Pasa una ambulancia.', 'M:cuela': 'Una moto aprovecha el pasillo para adelantar a todos.', 'A:sigue': 'A se queda en su sitio, orillado: el pasillo sigue siendo para emergencias.', 'K:pasa': 'Detrás venía un camión de bomberos, y pasa.', fin: 'El pasillo se mantiene mientras dure la retención. Casi nunca viene un solo vehículo.' } },
      { n: 'Mal: se mete detrás de la moto', ok: false, res: 'Los bomberos, detrás de A', cola: 10,
        actores: [...fila('I', 2, [58, 40, 22, -14, -32], junto(-0.9)), A({ u: 4, carril: 2, orilla: -0.9, v: 4, vel: 4, plan: [{ cuando: { tras: 'M:cuela', mas: 1.8 }, haz: 'carril', a: 1.5, cede: false, dur: 2.6, suceso: 'mete', sigue: true }, { haz: 'vel', v: 20 }] }), ...fila('R', 1, [66, 48, 30, 12, -6, -24, -42], junto(0.8)), U({ u: -62, carril: 1.5, v: 50, vel: 50 }), { id: 'M', nombre: 'Moto', tipo: 'moto', color: 0x2b2d33, u: -112, carril: 1.5, v: 42, vel: 42, plan: [{ cuando: { t: 6 }, haz: 'vel', v: 42, suceso: 'cuela' }] }, { id: 'K', nombre: 'Bomberos', tipo: 'bomberos', color: ROJO, u: -200, carril: 1.5, v: 46, vel: 46 }],
        textos: { inicio: 'Retención en la autovía, con el pasillo abierto. Pasa una ambulancia.', 'M:cuela': 'Una moto aprovecha el pasillo para adelantar a todos.', 'A:mete': '«Si pasa ella, yo también». A se mete en el pasillo.', 'K:alcanza': 'Llega un camión de bomberos y A ya no tiene dónde apartarse.', fin: 'El pasillo no es un carril para adelantar. Con la calzada llena, además, está prohibido cambiar de carril para ganar puestos.' } },
    ],
  },
  {
    id: 'SI-09', grupo: 'x_orden', corto: 'Ambulancia en el túnel', titulo: 'Túnel de un carril por sentido y una ambulancia detrás', yo: 'A', dur: 32,
    via: { clase: 'convencional', vmax: 80, vista: 190, encuadre: 40, arcen: 1, linea: [[Infinity, 'continua']], tunel: { u0: -130, u1: 170 }, apartadero: { u0: 16, u1: 62 } }, norma: 'RGC arts. 69, 95.6 y 97.3', fuente: 'Norma y prudencia',
    mirada: { t: 4, pista: 'Un apartadero más adelante', donde: { u: 30, der: 6 }, conflicto: 'La ambulancia no puede pasar si te paras aquí', falsas: ['El túnel se acaba ya', 'El coche de enfrente, que se te viene encima'] },
    suena: [{ de: 'U', t: 0.6, dur: 9, que: 'sirena', alto: 3.2 }],
    variantes: [
      { n: 'Bien: usa el apartadero', ok: true,
        actores: [A({ modelo: 'qashqai', u: -86, carril: 1, v: 62, vel: 62, faros: 'cruce', plan: [{ cuando: { t: 2.2 }, haz: 'vel', v: 46, suceso: 'afloja2' }, { cuando: { u: -26 }, haz: 'carril', a: 'apartadero', dur: 2.8, suceso: 'aparta', sigue: true }, { haz: 'vel', v: 32 }, { haz: 'para', u: 51, hasta: { pasa: 'U' }, suceso: 'mete' }, { haz: 'luces', suceso: 'pasada' }, { haz: 'para', ya: true, seg: 1 }, { haz: 'carril', a: 1, dur: 2.8, suceso: 'vuelve' }, { haz: 'vel', v: 60 }] }), U({ u: -196, carril: 1, v: 66, vel: 66 }), C({ sentido: -1, u: 92, carril: 1, v: 58, vel: 58, faros: 'cruce' }), D({ sentido: -1, u: 150, carril: 1, v: 58, vel: 58, faros: 'cruce' })],
        textos: { inicio: 'Túnel con un carril por sentido. Detrás suena una sirena.', 'A:afloja2': 'A baja un poco la velocidad, sin pararse: aquí la ambulancia no cabe.', 'A:aparta': 'Hay un apartadero. A avisa y se mete.', 'A:pasada': 'La ambulancia pasa sin invadir el otro sentido.', 'A:vuelve': 'A mira, avisa y vuelve al carril.', fin: 'En un túnel estrecho se sigue hasta donde de verdad puedas quitarte: un apartadero o la salida. Y nunca se baja uno del coche.' } },
      { n: 'Mal: se para en medio y se baja', ok: false, res: 'La ambulancia, parada detrás', dur: 24, cola: 12,
        actuan: [{ id: 'P', de: 'A', plaza: 'cond', modelo: 'adulto2', color: 0x7a4038, guion: [{ haz: 'mira', tras: 'A:para', mas: 0.3, giro: 70, dur: 1.4 }, { haz: 'abre', puerta: 'cond' }, { haz: 'baja', puerta: 'cond', como: 'baja' }, { haz: 'gira', hacia: { de: 'U', p: [0, 0] } }, { haz: 'espera', dur: 9 }] }],
        actores: [A({ modelo: 'qashqai', u: -86, carril: 1, v: 62, vel: 62, faros: 'cruce', plan: [{ cuando: { t: 2.2 }, haz: 'vel', v: 46, suceso: 'afloja2' }, { cuando: { u: -40 }, haz: 'para', u: -14, suceso: 'frena' }] }), U({ u: -196, carril: 1, v: 66, vel: 66, hueco0: 6 }), C({ sentido: -1, u: 92, carril: 1, v: 58, vel: 58, faros: 'cruce' }), D({ sentido: -1, u: 150, carril: 1, v: 58, vel: 58, faros: 'cruce' })],
        textos: { inicio: 'Túnel con un carril por sentido. Detrás suena una sirena.', 'A:frena': 'A se para donde está, treinta metros antes del apartadero.', 'A:para': 'Y se baja a hacer señas, con coches pasando al lado.', fin: 'Pararse en el carril tapona el túnel, y bajar a la calzada te pone en peligro. Con seguir unos metros bastaba.' } },
    ],
  },
  {
    id: 'SI-10', grupo: 'x_orden', corto: 'La grúa por el arcén', titulo: 'Atasco en la autovía: por el arcén viene la grúa', yo: 'A', dur: 26,
    via: { ...AUT, vista: 130, encuadre: 38 }, grua: 'G', vial: [{ que: 'rotativo', en: 'G', x: 2.7, y: 3.5, z: [-0.6, 0.6] }], norma: 'RGC arts. 36.4 y 31.1', fuente: 'Norma',
    mirada: { t: 4.6, pista: 'Luces ámbar que vienen por el arcén', donde: 'G', conflicto: 'La grúa pasa pegada a tu derecha', falsas: ['El arcén está vacío', 'La grúa va por el pasillo del centro'] },
    variantes: [
      { n: 'Bien: deja el arcén libre', ok: true,
        actores: [...fila('I', 2, [62, 48, 34, 20, 6, -8, -22, -36], () => ({ parado: true, orilla: -0.7 })), A({ u: 2, carril: 1, parado: true, orilla: 0.25, plan: [], avisos: [di(4.4, 'quieto')] }), ...fila('R', 1, [44, 30, 16, -12, -26, -40], () => ({ parado: true, orilla: 0.25 })), { id: 'G', nombre: 'Grúa', tipo: 'rigido', color: 0xe8b21c, u: -78, carril: 'arcen', orilla: 0.1, v: 28, vel: 28, plan: [{ cuando: { delante: ['A', 5] }, haz: 'luces', suceso: 'pasa' }] }, E({ nombre: 'Averiado', u: 92, carril: 1, parado: true, averiado: true, v16: true })],
        textos: { inicio: 'La autovía está parada. Más adelante hay un coche averiado.', 'A:quieto': 'A tiene curiosidad, pero no asoma el coche: mira antes el espejo derecho.', 'G:pasa': 'La grúa pasa por el arcén, despacio y con sus luces.', fin: 'En un atasco el arcén no está vacío: por él llegan las grúas y conservación, a 30 como mucho, y los vehículos de emergencia.' } },
      { n: 'Mal: se asoma a mirar', ok: false, res: 'A le corta el paso a la grúa', cola: 10,
        actores: [...fila('I', 2, [62, 48, 34, 20, 6, -8, -22, -36], () => ({ parado: true, orilla: -0.7 })), A({ u: 2, carril: 1, orilla: 0.25, v: 0, vel: 7, atento: false, plan: [{ haz: 'para', ya: true, hasta: { t: 4.6 } }, { haz: 'carril', orilla: 2.5, dur: 2.2, int: false, cede: false, suceso: 'asoma' }, { haz: 'para', ya: true, dec: 3 }] }), ...fila('R', 1, [44, 30, 16, -12, -26, -40], () => ({ parado: true, orilla: 0.25 })), { id: 'G', nombre: 'Grúa', tipo: 'rigido', color: 0xe8b21c, u: -78, carril: 'arcen', orilla: 0.1, v: 28, vel: 28, hueco0: 3 }, E({ nombre: 'Averiado', u: 92, carril: 1, parado: true, averiado: true, v16: true })],
        textos: { inicio: 'La autovía está parada. Más adelante hay un coche averiado.', 'A:asoma': 'A saca el coche al arcén para ver qué pasa. No ha mirado el espejo.', 'G:para': 'La grúa que venía a despejar el atasco se queda detrás de A.', fin: 'Asomarse al arcén no te adelanta nada y retrasa a quien viene a quitar el atasco.' } },
    ],
  },
];
// BZ-07: el accidente que tapa la carretera, de noche y sin luces
const X1 = { id: 'X1', nombre: 'Accidentado', tipo: 'turismo', color: GRIS, u: 74, carril: 1, parado: true, sinConductor: true, faros: 'no', emerg: true }, X2 = { id: 'X2', nombre: 'Accidentado', tipo: 'turismo', color: ROJO, sentido: -1, u: 80, carril: 1, parado: true, sinConductor: true, faros: 'no' };
const APARCADOS = [[-22, GRIS], [-14, NARANJA], [-6, VERDE], [30.5, ROJO], [38, GRIS]].map(([u, color], i) => ({ id: 'P' + (i + 1), nombre: 'Aparcado', tipo: 'turismo', color, u, carril: 'aparca', parado: true }));
const MOTO = x => ({ id: 'G', nombre: 'Agente en moto', tipo: 'moto', color: BLANCO, ...x });
// BZ-10: abre un coche con bandera roja, siguen los ciclistas y cierra otro con la verde
const PASO = { llega: 24, linea: 24, cruza: 24, sale: 24 }, MARCHA = [G({ id: 'R', nombre: 'Coche con bandera roja', ruta: { entra: OESTE }, dLin: 22, v0: 24, vel: PASO }), ...[52, 55, 57.5, 61, 74, 77, 80].map((d, i) => ({ id: 'C' + (i + 1), nombre: 'Ciclista', tipo: 'ciclista', color: TINTES[i % 6], grupo: 'marcha', ruta: { entra: OESTE, lat: [[60, i % 2 ? -0.5 : 0.5], [-60, i % 2 ? -0.5 : 0.5]] }, dLin: d, v0: 24, vel: PASO })), G({ id: 'V', nombre: 'Coche con bandera verde', ruta: { entra: OESTE }, dLin: 100, v0: 24, vel: PASO, avisos: [di(12.2, 'llega')] })];
const BRAZOS = [
  {
    id: 'BZ-01', grupo: 'x_orden', corto: 'Brazo recto: izquierda', titulo: 'Un coche antiguo saca el brazo recto por la ventanilla', yo: 'A', dur: 18,
    cruce: { forma: 'T', falta: ESTE, carriles: 1 }, norma: 'RGC arts. 109.2.a, 84.2 y 87.1.c', fuente: 'Norma',
    mirada: { t: 3.4, pista: 'Un brazo recto por la ventanilla', donde: 'B', conflicto: 'B gira a la izquierda y te cruza', falsas: ['B saluda a alguien de la acera', 'B te deja que le adelantes'] },
    avisaBrazo: [{ de: 'B', gestos: [{ t: 2, dur: 6.2, gesto: 'izq' }] }], acerca: [{ a: 'B', t: 2.4, dur: 4.4, ...BRAZO }],
    variantes: [
      { n: 'Bien: espera detrás', ok: true,
        actores: [A({ ruta: { entra: SUR }, dLin: 53, avisos: [di(2.6, 've')] }), VIEJO({ ruta: { entra: SUR, gira: 'izq', int: false }, dLin: 41 })],
        textos: { inicio: 'Delante de A va un coche antiguo. Sus intermitentes no funcionan.', 'A:ve': 'Brazo horizontal con la palma hacia abajo: se va hacia ese lado, a la izquierda.', 'B:gira': 'B gira. A ha guardado la distancia y no le adelanta.', fin: 'El brazo vale lo mismo que el intermitente. Recto y con la palma hacia abajo: a la izquierda.' } },
      { n: 'Mal: lo toma por un saludo', ok: false, res: 'A y B se golpean',
        actores: [A({ ruta: { entra: SUR, lat: [[30, 0], [14, -3.1], [-8, -3.1], [-24, 0]] }, dLin: 53, atento: false, vel: { llega: 30, linea: 30, cruza: 32 }, avisos: [di(2.6, 've')] }), VIEJO({ ruta: { entra: SUR, gira: 'izq', int: false }, dLin: 41 })],
        textos: { inicio: 'Delante de A va un coche antiguo. Sus intermitentes no funcionan.', 'A:ve': '«Estará saludando». A ve que B frena y sale a adelantarle.', choque: 'B giraba a la izquierda, como avisaba con el brazo.', fin: 'Si alguien saca el brazo y afloja, te está avisando de algo. No se adelanta a quien ya ha señalado que se va a la izquierda.' } },
    ],
  },
  {
    id: 'BZ-02', grupo: 'x_orden', corto: 'Brazo doblado: derecha', titulo: 'El conductor de al lado saca el brazo doblado hacia arriba', yo: 'A', dur: 20,
    via: { clase: 'calle', carriles: 2, vmax: 50, vista: 110, encuadre: 34 }, norma: 'RGC arts. 109.2.a y 74.2', fuente: 'Norma y prudencia',
    mirada: { t: 3.6, pista: 'Un brazo doblado hacia arriba', donde: 'B', conflicto: 'B se viene a tu carril', falsas: ['B se apoya en el techo', 'B se va a la izquierda'] },
    avisaBrazo: [{ de: 'B', gestos: [{ t: 2, dur: 6.4, gesto: 'der' }] }], acerca: [{ a: 'B', t: 2.4, dur: 4.2, ...BRAZO }],
    variantes: [
      { n: 'Bien: le hace sitio', ok: true,
        actores: [A({ u: -66, carril: 1, v: 44, vel: 44, plan: [{ cuando: { t: 3.4 }, haz: 'vel', v: 33, suceso: 've' }, { cuando: { tras: 'B:seVa', mas: 3.5 }, haz: 'vel', v: 42 }] }), VIEJO({ u: -52, carril: 2, v: 42, vel: 40, plan: [{ cuando: { t: 5.4 }, haz: 'carril', a: 1, int: false, cede: false, dur: 3.2, suceso: 'seVa' }] })],
        textos: { inicio: 'Dos carriles. A la izquierda y un poco por delante va un coche antiguo sin intermitentes.', 'A:ve': 'Brazo doblado hacia arriba: se va al lado contrario al del brazo, a la derecha. A afloja.', 'B:seVa': 'B pasa al carril de A, y tiene hueco.', fin: 'Brazo doblado hacia arriba con la palma extendida: se va hacia la derecha.' } },
      { n: 'Mal: se mete por su derecha', ok: false, res: 'A y B se golpean',
        actores: [A({ u: -66, carril: 1, v: 44, vel: 44, atento: false, plan: [{ cuando: { t: 3.4 }, haz: 'vel', v: 50, suceso: 've' }] }), VIEJO({ u: -52, carril: 2, v: 42, vel: 40, plan: [{ cuando: { t: 5.4 }, haz: 'carril', a: 1, int: false, cede: false, dur: 3.2, suceso: 'seVa' }] })],
        textos: { inicio: 'Dos carriles. A la izquierda y un poco por delante va un coche antiguo sin intermitentes.', 'A:ve': 'A ve un brazo, no lo entiende y acelera para pasar.', choque: 'B se iba a la derecha y A estaba justo ahí.', fin: 'El brazo sale siempre por la izquierda. Si se dobla hacia arriba, el coche se va a la derecha. B debía esperar un hueco, y A no acelerar.' } },
    ],
  },
  {
    id: 'BZ-03', grupo: 'x_orden', corto: 'Palma atrás: recula', titulo: 'El de delante se para y enseña la palma hacia atrás', yo: 'A', dur: 26,
    via: { clase: 'calle', carriles: 1, vmax: 30, vista: 90, encuadre: 26, aparca: { u0: -60, u1: 70 } }, norma: 'RGC arts. 109.2.b, 80.1, 80.2 y 54.1', fuente: 'Norma',
    mirada: { t: 5.6, pista: 'Un brazo recto con la palma hacia atrás', donde: 'B', conflicto: 'B va a dar marcha atrás', falsas: ['B gira a la izquierda', 'B te pide que te acerques'] },
    avisaBrazo: [{ de: 'B', gestos: [{ t: 4.2, dur: 6.6, gesto: 'atras' }] }], acerca: [{ a: 'B', t: 4.4, dur: 5, ...BRAZO }],
    variantes: [
      { n: 'Bien: le deja sitio', ok: true,
        actores: [A({ u: -62, carril: 1, v: 30, vel: 30, plan: [{ cuando: { t: 3 }, haz: 'para', u: -6.5, hasta: { tras: 'B:aparca', mas: 3 }, suceso: 've' }] }), VIEJO({ u: -32, carril: 1, v: 26, vel: 26, plan: [{ haz: 'para', u: 14.5, seg: 3 }, { haz: 'atras', m: 7.5, v: 6, suceso: 'recula' }, { haz: 'vel', v: 8 }, { haz: 'carril', a: 'aparca', int: false, cede: false, dur: 3.4, suceso: 'aparca' }, { haz: 'para', u: 22 }] }), ...APARCADOS],
        textos: { inicio: 'Calle estrecha. El coche antiguo de delante busca aparcamiento y se pasa del hueco.', 'A:ve': 'B se para. Brazo recto con la palma hacia atrás: va a recular. A se detiene lejos.', 'B:recula': 'B da marcha atrás unos metros y tiene sitio.', 'B:aparca': 'Ahora entra en el hueco y la calle queda libre.', fin: 'Palma hacia atrás: marcha atrás. Sin luz de marcha atrás, el brazo es el único aviso.' } },
      { n: 'Mal: se pega detrás', ok: false, res: 'B toca a A al recular',
        actores: [A({ u: -62, carril: 1, v: 30, vel: 30, hueco0: 1.1, distancia: 0.8, avisos: [di(6.4, 've')] }), VIEJO({ u: -32, carril: 1, v: 26, vel: 26, atento: false, plan: [{ haz: 'para', u: 14.5, seg: 3 }, { haz: 'atras', m: 7.5, v: 6, suceso: 'recula' }] }), ...APARCADOS],
        textos: { inicio: 'Calle estrecha. El coche antiguo de delante busca aparcamiento y se pasa del hueco.', 'A:ve': 'A no entiende el gesto y se arrima hasta casi tocarle.', choque: 'B recula, como había avisado, y no tiene sitio.', fin: 'Si el de delante se para y enseña la palma hacia atrás, déjale varios metros. Pegarte le quita el sitio.' } },
    ],
  },
  {
    id: 'BZ-04', grupo: 'x_orden', corto: 'Brazo arriba y abajo: frena', titulo: 'El de delante mueve el brazo de arriba abajo, muy deprisa', yo: 'A', dur: 28,
    via: { clase: 'convencional', vmax: 90, vista: 170, encuadre: 40, linea: [[Infinity, 'discontinua']], senalAdelantar: false }, norma: 'RGC arts. 109.2.c, 86.1 y 54.1', fuente: 'Norma',
    mirada: { t: 4.4, pista: 'Un brazo que sube y baja muy rápido', donde: 'B', conflicto: 'B va a frenar mucho', falsas: ['B te invita a adelantarle', 'B se queja de tu forma de conducir'] },
    avisaBrazo: [{ de: 'B', gestos: [{ t: 2.4, dur: 5.4, gesto: 'frena' }] }], acerca: [{ a: 'B', t: 2.8, dur: 4.2, ...BRAZO }],
    variantes: [
      { n: 'Bien: frena con él', ok: true,
        actores: [A({ u: -152, carril: 1, v: 72, vel: 72, plan: [{ cuando: { t: 3.6 }, haz: 'vel', v: 50, suceso: 've' }] }), VIEJO({ u: -118, carril: 1, v: 68, vel: 68, plan: [{ cuando: { t: 4.2 }, haz: 'para', u: 48, hasta: { tras: 'O5:llega', mas: 0.8 }, suceso: 'frena' }, { haz: 'vel', v: 60 }] }), ...[0, 1, 2, 3, 4].map(i => ({ id: 'O' + (i + 1), nombre: 'Oveja', tipo: 'oveja', color: 0xe9e2d0, camino: [[64 + i * 1.7, 9 + i * 1.5], [65 + i * 1.7, -9.5 - i * 0.6]], vel: 4.6, atento: false }))],
        textos: { inicio: 'Carretera de doble sentido. Delante, un coche antiguo que tapa parte de la vista.', 'A:ve': 'Movimientos cortos y rápidos de arriba abajo: va a frenar. A afloja ya.', 'B:para': 'Hay ovejas cruzando. A se detiene detrás con espacio de sobra.', 'O5:llega': 'Ya han pasado.', fin: 'De arriba abajo, corto y rápido: freno. Para invitar a adelantar, el brazo va de atrás adelante.' } },
      { n: 'Mal: entiende «adelántame»', ok: false, res: 'A frena a fondo ante las ovejas',
        actores: [A({ u: -152, carril: 1, v: 72, vel: 72, alcance: 52, plan: [{ cuando: { t: 3.6 }, haz: 'adelanta', a: 'B', mira: false, vel: 78, desiste: false, vuelve: 12, suceso: 've' }] }), VIEJO({ u: -118, carril: 1, v: 68, vel: 68, plan: [{ cuando: { t: 4.2 }, haz: 'para', u: 48, suceso: 'frena' }] }), ...[0, 1, 2, 3, 4].map(i => ({ id: 'O' + (i + 1), nombre: 'Oveja', tipo: 'oveja', color: 0xe9e2d0, camino: [[64 + i * 1.7, 9 + i * 1.5], [65 + i * 1.7, -9.5 - i * 0.6]], vel: 4.6, atento: false }))],
        textos: { inicio: 'Carretera de doble sentido. Delante, un coche antiguo que tapa parte de la vista.', 'A:ve': '«Me dice que pase». A sale a adelantar.', 'A:frenazo': 'B estaba avisando de que frenaba: hay ovejas en la calzada.', fin: 'No son el mismo gesto. De arriba abajo es «freno»; de atrás adelante, «puedes adelantarme».' } },
    ],
  },
  {
    id: 'BZ-05', grupo: 'x_orden', corto: 'Brazos en cruz', titulo: 'Un agente de espaldas a ti, con los brazos abiertos', yo: 'A', dur: 30,
    cruce: { forma: 'cruz', carriles: 1, w: 3.7, senal: ['', '', '', ''], agente: { fases: [{ t: 0, gesto: 'brazos', eje: 'EO', mira: NORTE }, { t: 13, gesto: 'brazos', eje: 'NS', mira: ESTE }] } }, norma: 'RGC anexo I, 1.1.b; art. 56.2', fuente: 'Norma',
    mirada: { t: 3, pista: 'Los brazos abiertos te cortan el paso', donde: { x: 0, y: 0 }, conflicto: 'B y C tienen paso y van a cruzar', falsas: ['Está de espaldas: no va contigo', 'El de enfrente también espera'] },
    acerca: [{ a: [0, 0], giro: -Math.PI / 2, t: 1.6, dur: 4.6, cam: [8.5, 2.6, 2.3], mira: [0, 0, 1.25], ve: [0, 0, 1.15], cabe: 2.6 }],
    variantes: [
      { n: 'Bien: se para aunque no le mire', ok: true,
        actores: [A({ ruta: { entra: SUR }, dLin: 46, avisos: [di(1.8, 've'), di(13.2, 'giro')] }), D({ ruta: { entra: NORTE }, dLin: 40 }), B({ ruta: { entra: OESTE }, dLin: 47, cede: false, atento: false, vel: { llega: 30, linea: 30, cruza: 30 } }), C({ ruta: { entra: ESTE }, dLin: 74 }), E({ ruta: { entra: ESTE }, dLin: 98 })],
        textos: { inicio: 'Un agente regula el cruce. Está de espaldas a A, con los brazos en cruz.', 'A:ve': 'Los brazos hacen de barrera. Paran los que vienen de frente y también los de su espalda.', 'B:entra': 'Pasan los que le llegan de costado, siguiendo la línea de los brazos.', 'A:giro': 'El agente se gira. Ahora los brazos cortan la otra calle.', 'A:entra': 'Pasan A y el de enfrente.', fin: 'Pecho o espalda: parado. Costado: pasas. No importa hacia dónde mire.' } },
      { n: 'Mal: «no me mira a mí»', ok: false, res: 'A y B se golpean',
        actores: [A({ ruta: { entra: SUR }, dLin: 46, saltaAgente: true, atento: false, cede: false, avisos: [di(1.8, 've'), di(13.2, 'giro')] }), D({ ruta: { entra: NORTE }, dLin: 40 }), B({ ruta: { entra: OESTE }, dLin: 47, cede: false, atento: false, vel: { llega: 30, linea: 30, cruza: 30 } }), C({ ruta: { entra: ESTE }, dLin: 74 }), E({ ruta: { entra: ESTE }, dLin: 98 })],
        textos: { inicio: 'Un agente regula el cruce. Está de espaldas a A, con los brazos en cruz.', 'A:ve': '«Está de espaldas, no va conmigo». A sigue.', choque: 'B tenía paso: venía por el costado del agente.', fin: 'La señal es para todos los que cortan la línea de sus brazos, vengan de frente o por detrás.' } },
    ],
  },
  {
    id: 'BZ-06', grupo: 'x_orden', corto: 'Ya estabas dentro', titulo: 'El agente levanta el brazo cuando ya estás en el cruce', yo: 'A', dur: 24,
    cruce: { forma: 'cruz', carriles: 1, w: 3.7, senal: ['', '', '', ''], agente: { x: 0, y: 0, fases: [{ t: 0, gesto: 'brazos', eje: 'NS', mira: ESTE }, { t: 5, gesto: 'alto', mira: SUR }, { t: 13, gesto: 'brazos', eje: 'EO', mira: SUR }] } }, norma: 'RGC anexo I, 1.1.a; art. 56.2', fuente: 'Norma',
    mirada: { t: 3.6, pista: 'El agente empieza a girarse', donde: { x: 0, y: 0 }, conflicto: 'La otra calle va a tener paso', falsas: ['Los de los lados arrancan ya', 'El agente te saluda'] },
    acerca: [{ a: [0, 0], giro: -Math.PI / 2, t: 4.6, dur: 3.6, cam: [8.5, 3, 2.6], mira: [0, 0, 1.4], ve: [0, 0, 1.4], cabe: 3 }],
    variantes: [
      { n: 'Bien: termina de cruzar', ok: true,
        actores: [A({ ruta: { entra: SUR }, dLin: 37, avisos: [di(7.2, 'dentro'), di(13.2, 'giro')] }), D({ ruta: { entra: SUR }, dLin: 72 }), B({ ruta: { entra: ESTE }, dLin: 3, v0: 0 }), C({ ruta: { entra: OESTE }, dLin: 3, v0: 0 })],
        textos: { inicio: 'El agente da paso a la calle de A. Los de los lados esperan.', 'agente:alto': 'Levanta el brazo: se para todo el que se acerca.', 'A:dentro': 'A ya estaba dentro. Termina de cruzar, sin acelerones.', 'D:para': 'D venía detrás y no había entrado: se para en la línea.', 'A:giro': 'Cruce vacío. Ahora da paso a la otra calle.', fin: 'El brazo en alto no obliga a pararse a quien ya está dentro del cruce. Se termina de cruzar.' } },
      { n: 'Mal: se clava en medio', ok: false, res: 'A tapa el cruce', dur: 24,
        actores: [A({ ruta: { entra: SUR }, dLin: 37, paraEn: [{ dLin: -5.5, desde: 5, hasta: 40 }], avisos: [di(7.2, 'dentro'), di(13.2, 'giro')] }), D({ ruta: { entra: SUR }, dLin: 72 }), B({ ruta: { entra: ESTE }, dLin: 3, v0: 0 }), C({ ruta: { entra: OESTE }, dLin: 3, v0: 0 })],
        textos: { inicio: 'El agente da paso a la calle de A. Los de los lados esperan.', 'agente:alto': 'Levanta el brazo: se para todo el que se acerca.', 'A:dentro': 'A ya había entrado, y se queda clavado.', 'A:giro': 'El agente da paso a la otra calle, pero A la está tapando.', fin: 'Pararse dentro es peor que seguir. Si ya has entrado, sales del cruce.' } },
    ],
  },
  {
    id: 'BZ-07', grupo: 'x_orden', corto: 'Luz roja que se mueve', titulo: 'De noche, alguien balancea una luz roja hacia ti', yo: 'A', dur: 28, ambiente: 'noche',
    via: { clase: 'convencional', vmax: 90, vista: 150, encuadre: 40, noche: true, linea: [[Infinity, 'continua']] }, norma: 'RGC anexo I, 1.1.c; art. 141.1', fuente: 'Norma',
    agente: { u: 14, der: 4.7, mira: 1, fases: [{ t: 0, gesto: null }] }, agenteHace: [{ t: 0.3, dur: 40, haz: 'luz', color: 'roja' }],
    mirada: { t: 4, pista: 'Una luz roja que va de lado a lado', donde: { u: 14, der: 4.7 }, conflicto: 'La carretera está cortada más adelante', falsas: ['Un ciclista con su piloto rojo', 'Es para los que vienen de frente'] },
    acerca: [{ a: { u: 14, der: 4.7 }, t: 2.6, dur: 5, cam: [-6.4, 2.2, 1.7], mira: [0, 0.2, 1.1], ve: [0, 0, 1], cabe: 2.6 }],
    variantes: [
      { n: 'Bien: se detiene', ok: true,
        actores: [A({ u: -150, carril: 1, v: 78, vel: 78, faros: 'cruce', plan: [{ cuando: { t: 3 }, haz: 'vel', v: 50, suceso: 've' }, { cuando: { u: -52 }, haz: 'para', u: 6 }] }), G({ u: 48, carril: 'arcen', parado: true, faros: 'cruce', nombre: 'Coche del agente' }), X1, X2],
        textos: { inicio: 'De noche. Al fondo hay luces azules y una luz roja que se mueve.', 'A:ve': 'Es un agente que balancea una luz hacia A. A levanta el pie y frena.', 'A:para': 'Se detiene antes de llegar a él, y espera a que le dé paso.', fin: 'Luz roja o amarilla que se balancea hacia ti: hay que detenerse, aunque todavía no se vea el motivo.' } },
      { n: 'Mal: cree que es para otro', ok: false, res: 'A frena a fondo ante el accidente', cola: 9,
        actores: [A({ u: -150, carril: 1, v: 78, vel: 78, faros: 'cruce', alcance: 48, plan: [{ cuando: { t: 3 }, haz: 'vel', v: 66, suceso: 've' }] }), G({ u: 48, carril: 'arcen', parado: true, faros: 'cruce', nombre: 'Coche del agente' }), X1, X2],
        textos: { inicio: 'De noche. Al fondo hay luces azules y una luz roja que se mueve.', 'A:ve': '«Será para los que vienen de frente». A solo afloja un poco.', 'A:frenazo': 'Dos coches accidentados tapan la carretera.', fin: 'La orden es para aquellos hacia los que apunta la luz. Si te viene de cara, es para ti.' } },
    ],
  },
  {
    id: 'BZ-08', grupo: 'x_orden', corto: 'El silbato', titulo: 'Pitidos cortos o un pitido largo', yo: 'A', dur: 28,
    cruce: { forma: 'cruz', carriles: 1, w: 3.7, senal: ['', '', '', ''], agente: { fases: [{ t: 0, gesto: 'brazos', eje: 'EO', mira: SUR, baja: 3 }, { t: 6.2, gesto: 'alto', mira: SUR }, { t: 13.5, gesto: 'brazos', eje: 'NS', mira: ESTE }] } }, norma: 'RGC anexo I, 1.1.e y 1.1.a', fuente: 'Norma',
    agenteHace: [{ t: 5.4, dur: 3, haz: 'cortos' }, { t: 13.9, dur: 2.2, haz: 'largo' }],
    mirada: { t: 6.6, pista: 'Pitidos cortos y seguidos', donde: { x: 0, y: 0 }, conflicto: 'Queda un coche cruzando', falsas: ['Te está metiendo prisa', 'Ya te toca pasar'] },
    acerca: [{ a: [0, 0], giro: -Math.PI / 2, t: 5, dur: 4.4, cam: [8.6, 2, 4.4], mira: [0, 0, 1.6], ve: [0, 0, 1.6], cabe: 3.2 }],
    variantes: [
      { n: 'Bien: espera al largo', ok: true,
        actores: [A({ ruta: { entra: SUR }, dLin: 2.4, v0: 0, avisos: [di(5.6, 'cortos'), di(14, 'largo')] }), D({ ruta: { entra: NORTE }, dLin: 3, v0: 0 }), B({ ruta: { entra: OESTE, gira: 'izq' }, dLin: 45, cede: false, atento: false, vel: { giro: 13, cruza: 16 } }), C({ ruta: { entra: ESTE }, dLin: 26 }), E({ ruta: { entra: ESTE }, dLin: 76 })],
        textos: { inicio: 'Un agente regula el cruce. A es el primero de su fila y espera.', 'A:cortos': 'Pitidos cortos y seguidos: detención. A sigue parado.', 'E:para': 'La otra calle también se para. El cruce se vacía.', 'A:largo': 'Un pitido largo: se reanuda la marcha.', 'A:entra': 'Ahora sí. A sale.', fin: 'Cortos y seguidos, parar. Uno largo, seguir. Y fíjate siempre en los brazos.' } },
      { n: 'Mal: arranca con los cortos', ok: false, res: 'A y B se golpean',
        actores: [A({ ruta: { entra: SUR }, dLin: 2.4, v0: 0, saltaAgente: true, atento: false, cede: false, paraEn: [{ dLin: 2.3, hasta: 5.9 }], avisos: [di(5.6, 'cortos')] }), D({ ruta: { entra: NORTE }, dLin: 3, v0: 0 }), B({ ruta: { entra: OESTE, gira: 'izq' }, dLin: 45, cede: false, atento: false, vel: { giro: 13, cruza: 16 } }), C({ ruta: { entra: ESTE }, dLin: 26 }), E({ ruta: { entra: ESTE }, dLin: 76 })],
        textos: { inicio: 'Un agente regula el cruce. A es el primero de su fila y espera.', 'A:cortos': 'Pitidos cortos. A cree que le meten prisa y arranca.', choque: 'B ya estaba dentro, girando, y terminaba de salir.', fin: 'Los pitidos cortos mandan parar. Para salir hace falta el largo.' } },
    ],
  },
  {
    id: 'BZ-09', grupo: 'x_orden', corto: 'El agente en moto', titulo: 'Un agente en moto se pone a tu altura y baja el brazo', yo: 'A', dur: 34,
    via: { ...AUT, vista: 230 }, norma: 'RGC anexo I, 1.2.d; LTSV art. 76.j', fuente: 'Norma',
    motoAgente: { de: 'G', gestos: [{ tras: 'G:manda', dur: 7, gesto: 'baja' }] },
    cabeza2: [{ de: 'A', tras: 'G:manda', mas: 1.1, dur: 2.6, giro: 36 }],
    mirada: { t: 5, pista: 'Un agente en moto con el brazo hacia abajo', donde: 'G', conflicto: 'El agente te manda parar a la derecha', falsas: ['Quiere que le dejes pasar', 'Te avisa de un bache'] },
    acerca: [{ a: 'G', tras: 'G:manda', mas: 0.8, dur: 4.6, cam: [-5.4, -2.6, 1.9], mira: [0.5, -0.5, 1], ve: [0, -0.3, 1.1], cabe: 2.6, lupa: false }],
    variantes: [
      { n: 'Bien: para a la derecha', ok: true,
        actores: [A({ u: -225, carril: 1, v: 96, vel: 96, plan: [{ cuando: { tras: 'G:manda', mas: 2.2 }, haz: 'vel', v: 70, suceso: 'obedece' }, { haz: 'carril', a: 'arcen', dur: 3.6, suceso: 'arcen' }, { haz: 'para', ya: true, dec: 2.2 }] }), MOTO({ u: -262, carril: 2, v: 119, vel: 119, plan: [{ cuando: { delante: ['A', -9] }, haz: 'vel', v: 96, suceso: 'manda' }, { cuando: { tras: 'A:obedece' }, haz: 'vel', v: 73 }, { cuando: { tras: 'A:arcen', mas: 0.1 }, haz: 'carril', a: 'arcen', dur: 3.4, cede: false }, { haz: 'para', ya: true, dec: 2.6 }] }), C({ u: -70, carril: 1, v: 98, vel: 98 })],
        textos: { inicio: 'Un agente en moto adelanta a A y se queda a su altura.', 'G:manda': 'Brazo inclinado hacia abajo y quieto.', 'A:obedece': 'Manda parar a la derecha. A afloja y avisa.', 'A:arcen': 'Se va al arcén poco a poco.', 'A:para': 'Se detiene y espera dentro las indicaciones.', fin: 'Desde la moto, el brazo hacia abajo, inclinado y fijo, es una orden: detenerse en el lado derecho.' } },
      { n: 'Mal: le deja pasar y sigue', ok: false, res: 'A no obedece al agente', dur: 24,
        actores: [A({ u: -225, carril: 1, v: 96, vel: 96, plan: [{ cuando: { tras: 'G:manda', mas: 2.2 }, haz: 'vel', v: 84, suceso: 'nada' }, { cuando: { tras: 'A:nada', mas: 5 }, haz: 'vel', v: 96, suceso: 'sigue' }] }), MOTO({ u: -262, carril: 2, v: 119, vel: 119, plan: [{ cuando: { delante: ['A', -9] }, haz: 'vel', v: 96, suceso: 'manda' }, { cuando: { tras: 'A:nada', mas: 1 }, haz: 'vel', v: 85 }] }), C({ u: -70, carril: 1, v: 98, vel: 98 })],
        textos: { inicio: 'Un agente en moto adelanta a A y se queda a su altura.', 'G:manda': 'Brazo inclinado hacia abajo y quieto.', 'A:nada': '«Querrá pasar». A afloja un poco para dejarle sitio.', 'A:sigue': 'El agente no se va, y A sigue como si nada.', fin: 'No es un saludo ni pide paso. No respetar la orden de un agente es una infracción grave.' } },
    ],
  },
  {
    id: 'BZ-10', grupo: 'x_orden', corto: 'Bandera roja, amarilla y verde', titulo: 'Una marcha ciclista pasa por la calle a la que vas a salir', yo: 'A', dur: 36,
    cruce: { forma: 'T', falta: NORTE, carriles: 1, senal: ['', '', '', 'ceda'] }, norma: 'RGC anexo I, 1.2.a, b y c; art. 141.4', fuente: 'Norma',
    avisaBrazo: [{ de: 'R', plaza: 'cop', modelo: 'adulto5', color: 0x24407a, bandera: 'roja', gestos: [{ t: 0.1, dur: 60, gesto: 'bandera' }] }, { de: 'V', plaza: 'cop', modelo: 'adulto2', color: 0x24407a, bandera: 'verde', gestos: [{ t: 0.1, dur: 60, gesto: 'bandera' }] }],
    auxiliar: { x: -6.4, y: -7.4, mira: -Math.PI / 2, bandera: 'amarilla' },
    mirada: { t: 3, pista: 'Una bandera roja en el primer coche', donde: 'R', conflicto: 'La calle se cierra: vienen los ciclistas', falsas: ['Ya ha pasado el coche: puedes salir', 'El de la bandera amarilla te da paso'] },
    acerca: [{ a: 'R', t: 1.2, dur: 3.6, cam: [4.4, -5, 1.9], mira: [0, -0.6, 1.3], ve: [0, -0.8, 1.5], cabe: 2.8 }, { a: 'V', tras: 'V:llega', dur: 4.4, cam: [4.4, -5, 1.9], mira: [0, -0.6, 1.3], ve: [0, -0.8, 1.5], cabe: 2.8 }],
    variantes: [
      { n: 'Bien: espera a la verde', ok: true,
        actores: [A({ ruta: { entra: SUR, gira: 'der' }, dLin: 30, paraEn: [{ dLin: 0.8, hastaPase: 'V' }], avisos: [di(1.6, 'roja')] }), ...MARCHA],
        textos: { inicio: 'A va a salir a la calle principal. Se acerca una marcha ciclista con escolta.', 'A:roja': 'Bandera roja en el primer coche: desde que pasa, la calle queda cerrada.', 'A:para': 'Hay huecos entre los ciclistas, pero A no sale. La amarilla del auxiliar pide atención.', 'V:llega': 'Bandera verde en el último coche: detrás de él, la calle vuelve a estar abierta.', 'A:entra': 'Ahora sí puede salir.', fin: 'Roja, se cierra. Verde, se abre. Entre las dos no se entra, aunque quede un hueco grande.' } },
      { n: 'Mal: sale entre las dos', ok: false, res: 'Los ciclistas frenan a fondo',
        actores: [A({ ruta: { entra: SUR, gira: 'der' }, dLin: 30, cede: false, atento: false, paraEn: [{ dLin: 0.8, hasta: 6.7 }], avisos: [di(1.6, 'roja'), di(9.2, 'corta')] }), ...MARCHA],
        textos: { inicio: 'A va a salir a la calle principal. Se acerca una marcha ciclista con escolta.', 'A:roja': 'Pasa el coche de la bandera roja. A espera a que pase… el coche.', 'A:entra': 'Ve un hueco y sale.', 'A:corta': 'Los ciclistas se lo encuentran delante.', fin: 'La bandera roja no es solo para ese coche: cierra la calle hasta que pasa la verde.' } },
    ],
  },
];
export const GRUPOS_X_ORDEN = [{ id: 'x_orden', nombre: 'Sirenas y gestos de los agentes' }];
export const ESCENAS_X_ORDEN = [...SIRENAS, ...BRAZOS];
