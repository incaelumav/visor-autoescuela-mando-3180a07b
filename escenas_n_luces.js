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

// LT-05: carril bici a los dos lados de la calle norte-sur, con su propia luz
export const VBICI = [6, 12]; const CON_BICI = { forma: 'cruz', carriles: 1, bici: 'ns', semaforo: { ciclo: [{ dur: 15, verde: [] }, { dur: 24, verde: [NORTE, SUR] }, { dur: 15, verde: [ESTE, OESTE] }] } };
const CICLISTA = { tipo: 'ciclista', nombre: 'Ciclista', vel: { llega: 18, linea: 18, cruza: 15, sale: 18 }, avisos: [{ t: 6.1, suceso: 'verde' }] };
// LT-06: K se queda averiado nada más pasar el cruce; por el otro carril siguen pasando
const SALE_IZQ = [[-7.4, 0], [-15, -3.5]], AVERIADO = C({ entra: SUR, cEnt: 1, cSal: 1 }, { nombre: 'K', id: 'K', color: 0x8a8f98, emerg: 6.6, dLin: 14, vel: v(30), paraEn: [{ dLin: -17.5, hasta: 99 }] });
const PASAN = [{ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ruta: { entra: SUR, cEnt: 0, cSal: 0 }, dLin: 60 }, { id: 'E', nombre: 'E', tipo: 'turismo', color: BLANCO, ruta: { entra: SUR, cEnt: 0, cSal: 0 }, dLin: 76 }];
// LT-08: segundo semáforo, en la calle a la que se gira, con paso de peatones
export const V_PASO = [16, 40], LINEA2 = -23.4; const cebra = (brazo, a, h) => { const L = []; for (let b = -h + 0.25; b < h; b += 1) L.push({ que: 'linea', brazo, pts: [[a - 1.9, b + 0.25], [a + 1.9, b + 0.25]], ancho: 0.5 }); return L; };
const PEATON8 = { id: 'P', nombre: 'Peatón', tipo: 'peaton', color: NARANJA, ruta: { camina: ESTE, pts: [[28.3, -7], [28.3, 7]] }, dLin: 3, v0: 0, vel: { anda: 4.4 }, mira: false, atento: false, paraEn: [{ dLin: 0.4, hasta: 6.2 }] };
// LT-09: calle en curva; los raíles van por el carril de la izquierda de este sentido
const Av = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x }), marcaT = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const VIA9 = Array.from({ length: 130 }, (_, i) => ({ que: 'railes', a0: -130 + i * 2, a1: -128 + i * 2 + 0.02, b: [1.6] })), TRANVIA9 = { id: 'T', nombre: 'Tranvía', tipo: 'tranvia', color: BLANCO, u: -76, carril: 2, vel: 25, v: 25, atento: false, cede: false };
// LT-10: cola al otro lado de la vía
const COLA10 = hasta => [[-19.2, 0x8a8f98], [-25.9, NARANJA], [-32.6, BLANCO]].map(([dLin, color], i) => ({ id: 'Q' + (i + 1), nombre: 'Cola', tipo: 'turismo', color, ruta: { entra: SUR }, dLin, v0: 0, paraEn: [{ dLin, hasta: hasta - i * 0.5 }] }));
const OBRA = { tipo: 'rigido', nombre: 'Camión de obra', color: NARANJA, vel: { llega: 18, cruza: 16, giro: 14, sale: 22 } }, M = otro('M', ROJO, 'Moto', 'moto');
const BTITUBEA = B({ entra: SUR }, { dLin: 12, v0: 14, vel: { llega: 30, linea: 12 }, paraEn: [{ dLin: 5.6, hasta: 7.1 }, { dLin: 1.5, hasta: 12.6 }], avisos: [{ t: 7.5, suceso: 'rueda' }, { t: 9.3, suceso: 'duda' }] });

export const ESCENAS_N_LUCES = [
  {
    id: 'LT-01', doc: 'LU-01', grupo: 'n_luces', corto: 'Flecha abajo y stop', titulo: 'Flecha verde sobre tu carril y un stop en el cruce: el stop se hace', yo: 'A',
    cruce: DOS, semCruce: [PORTICO], norma: 'RGC anexo I, 4.3.b (semáforos de carril); señal R-2; art. 56.5. Con semáforo circular: anexo I, 4.2.e, y art. 133', fuente: NOR,
    mirada: { t: 1.4, pista: 'La flecha apunta al carril; el stop, al cruce', donde: { x: 8.6, y: -14 }, conflicto: 'B cruza por la calle preferente', falsas: ['El aspa roja de la izquierda', 'La calle ancha y vacía'], otros: ['C frena delante de ti en la avenida', 'Un peatón cruza por mitad de la calle'] },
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
    cruce: TRAM, dur: 26, camaraHacia: 160, semCruce: [{ tipo: 'franja', brazo: SUR, a: 11.6, b: 8.2, vuela: 6.45, luz: BARRA }, { tipo: 'franja', brazo: NORTE, a: 12.6, b: -8.2, vuela: 6.45, luz: BARRA, fondo: true }], norma: 'RGC anexo I, 4.4.2 (franja blanca) y 4.2.a; art. 56.3', fuente: NOR,
    pintadas: [{ que: 'railes', brazo: NORTE, a0: -150, a1: 150, b: [-1.75, 1.75], catenaria: true, postes: [-120, -90, -60, -30, 30, 60, 90, 120], borde: 8.1 },
      ...[NORTE, SUR].flatMap(brazo => [{ que: 'linea', brazo, pts: [[9.2, 3.5], [140, 3.5]], ancho: 0.15 }, { que: 'linea', brazo, pts: [[4, -3.5], [140, -3.5]], ancho: 0.15 }, { que: 'flecha', brazo, en: [17, 5.25], mov: ['recto', 'izq', 'der'] }])],
    mirada: { t: 8, pista: 'Barra blanca para el tranvía; tu semáforo, rojo', donde: { x: 1.75, y: 12.6, de: 4.6, alto: 6 }, conflicto: 'Giras por delante del tranvía', falsas: ['B, parado en la otra calle', 'La catenaria'], otros: ['B sale en verde y te corta el paso', 'El de detrás arranca y te da'] },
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
    mirada: { t: 3, pista: 'Dos rojos que se encienden por turnos', donde: { x: -9.6, y: -5.4, de: 2, alto: 3.4 }, conflicto: 'Sale un camión de bomberos', falsas: ['La otra cochera, cerrada', 'B, que viene de frente'], otros: ['B se mete en tu carril de frente', 'Un peatón cruza entre dos coches'] },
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
    mirada: { t: 4.4, pista: 'La calle que cruzas, vacía a los dos lados', donde: { x: 0, y: 0 }, conflicto: 'Si paras sin motivo, C se te echa encima', falsas: ['El ceda te obliga a parar siempre', 'C, detrás, tiene prisa'], nada: true, otros: ['Un coche sale por la derecha sin mirar', 'Un peatón cruza por la calle vacía', 'El de delante frena en el cruce'] },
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
  {
    id: 'LT-05', doc: 'LU-03', grupo: 'n_luces', corto: 'Verde para la bici', titulo: 'Se pone verde la bicicleta: el coche sigue en rojo', yo: 'A', dur: 26,
    cruce: CON_BICI, semCruce: [{ tipo: 'bici', brazo: SUR, a: 8.1, b: 5.75, verde: [VBICI] }, { tipo: 'bici', brazo: NORTE, a: 9.6, b: -5.6, verde: [VBICI], fondo: true }], norma: 'RGC anexo I, 4.4.1 (silueta de un ciclo) y 4.2.a; arts. 56.3 y 64', fuente: NOR,
    mirada: { t: 7, pista: 'La luz verde tiene forma de bicicleta', donde: { x: 5.6, y: 9.6, de: 1.6, alto: 2.6 }, conflicto: 'Giras por delante de la bici', falsas: ['B, parado en la otra calle', 'La calle a la que vas, vacía'], otros: ['Se te cruza un coche de frente', 'El de detrás te da al arrancar'] },
    variantes: [
      { n: 'Bien: espera su luz', ok: true,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 34 }), C({ entra: SUR, cEnt: 'bici' }, { ...CICLISTA, dLin: 1.4, v0: 0, saltaRojo: true, paraEn: [{ dLin: 1.35, hasta: 6.6 }] }), B({ entra: ESTE }, { dLin: 34 })],
        textos: { inicio: 'Vas a girar a la derecha. A tu lado, en el carril bici, espera C.', 'C:verde': 'Se enciende una bicicleta verde. Es solo para C: tu luz redonda sigue en rojo.', 'C:sale': 'C cruza tranquilo, sin nadie que le corte.', 'A:entra': 'Ahora se pone verde la tuya. A mira a la derecha y gira.', fin: 'Mira la forma de la luz: si lleva una bicicleta dibujada, no es para ti.' } },
      { n: 'Mal: sale con el primer verde', ok: false, espera: 'A:pasaRojo',
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 34, saltaRojo: true, cedeBici: false, ignora: ['C'], atento: false, paraEn: [{ dLin: 2.6, hasta: 6.5 }] }), C({ entra: SUR, cEnt: 'bici' }, { ...CICLISTA, dLin: 1.4, v0: 0, saltaRojo: true, paraEn: [{ dLin: 1.35, hasta: 6.6 }] }), B({ entra: ESTE }, { dLin: 34 })],
        textos: { inicio: 'Vas a girar a la derecha. A tu lado, en el carril bici, espera C.', 'C:verde': 'A ve algo verde de reojo y arranca.', choque: 'Golpe. Gira justo por donde sale la bici.', fin: 'Antes de arrancar, comprueba que el verde es redondo o una flecha para ti.' } },
      { n: 'Otra ocasión: vas en la bici', ok: true,
        actores: [A({ entra: SUR, cEnt: 'bici' }, { ...CICLISTA, nombre: 'A (tú)', dLin: 1.4, v0: 0, saltaRojo: true, paraEn: [{ dLin: 1.35, hasta: 7.4 }] }), C({ entra: SUR, gira: 'der' }, { dLin: 34 }), B({ entra: ESTE }, { dLin: 34 })],
        textos: { inicio: 'Ahora vas en la bici. A tu izquierda, C quiere girar a la derecha.', 'A:verde': 'Tu bicicleta verde. Antes de salir, mira que C siga parado.', 'A:sale': 'Sales el primero y te ven bien.', fin: 'Tu verde llega antes que el de los coches. Míralos igual: alguno se confunde.' } },
    ],
  },
  {
    id: 'LT-06', doc: 'LU-05', grupo: 'n_luces', corto: 'Atrapado en el cruce', titulo: 'Te quedas parado dentro del cruce y se abre el otro verde', yo: 'A', dur: 26,
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, semaforo: { ciclo: [{ dur: 11, verde: [NORTE, SUR] }, { dur: 24, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2 } }, norma: 'RGC art. 59.2 (salir del cruce sin esperar a tu verde); art. 59.1', fuente: NOR,
    mirada: { t: 13, pista: 'El carril izquierdo ya está libre', donde: { x: 1.75, y: 14 }, conflicto: 'B ya tiene verde y no puede pasar', falsas: ['Tu semáforo, que queda detrás', 'K, con las luces puestas'], otros: ['B se cambia al carril libre sin avisar', 'El tranvía vuelve marcha atrás'] },
    variantes: [
      { n: 'Bien: sale en cuanto puede', ok: true,
        actores: [A({ entra: SUR, cEnt: 1, cSal: 1, lat: SALE_IZQ }, { dLin: 28, vel: v(30), bloquea: true, ignora: ['K'], paraEn: [{ dLin: -7, hasta: 13.6 }], avisos: [{ t: 7.6, suceso: 'averia' }] }), AVERIADO, ...PASAN, B({ entra: ESTE }, { dLin: 40, reac: 1 })],
        textos: { inicio: 'Verde y sitio de sobra al otro lado. A entra detrás de K.', 'A:averia': 'K se queda averiado y A se para dentro del cruce. Por la izquierda pasan otros coches.', 'sem:verde0': 'Verde para la otra calle. El carril izquierdo ya está vacío.', 'A:sale': 'A avisa, mira el espejo y sale del cruce. No espera a su verde.', 'B:sale': 'B puede pasar.', fin: 'Si te quedas dentro y estorbas, sales en cuanto haya un sitio seguro. Si no lo hay, no lo fuerces.' } },
      { n: 'Mal: espera a su verde', ok: false, espera: 'B:atascado',
        actores: [A({ entra: SUR, cEnt: 1, cSal: 1, lat: SALE_IZQ }, { dLin: 28, vel: v(30), bloquea: true, ignora: ['K'], paraEn: [{ dLin: -7, hasta: 99 }], avisos: [{ t: 7.6, suceso: 'averia' }] }), AVERIADO, ...PASAN, B({ entra: ESTE }, { dLin: 40, reac: 1, avisos: [{ t: 17, suceso: 'atascado' }] })],
        textos: { inicio: 'Verde y sitio de sobra al otro lado. A entra detrás de K.', 'A:averia': 'K se queda averiado y A se para dentro del cruce. Por la izquierda pasan otros coches.', 'sem:verde0': 'Verde para la otra calle. El carril izquierdo ya está vacío.', 'B:atascado': 'A piensa que tiene que esperar a su verde. B no puede pasar.', fin: 'Tu semáforo ya ha quedado atrás. Dentro del cruce no se espera: se sale.' } },
    ],
  },
  {
    id: 'LT-07', doc: 'LU-09', grupo: 'n_luces', corto: 'Baja los brazos', titulo: 'El agente baja los brazos, pero la orden sigue', yo: 'A', dur: 28,
    cruce: { forma: 'cruz', carriles: 1, w: 3.7, senal: ['', '', '', ''], agente: { fases: [{ t: 0, gesto: 'brazos', eje: 'EO', mira: SUR, baja: 6 }, { t: 16, gesto: 'brazos', eje: 'NS', mira: ESTE }] } }, norma: 'RGC anexo I, 1.1.b; arts. 56.2 y 133.1', fuente: NOR,
    mirada: { t: 7.5, pista: 'Ha bajado los brazos sin moverse del sitio', donde: { x: 0, y: 0 }, conflicto: 'B y C tienen paso', falsas: ['Brazos abajo: ya puedes', 'La calle de enfrente, vacía'], otros: ['El agente te manda acelerar', 'Se enciende el semáforo en rojo'] },
    variantes: [
      { n: 'Bien: sigue parado', ok: true,
        actores: [A({ entra: SUR }, { dLin: 34, avisos: [{ t: 6.3, suceso: 'baja' }, { t: 16.2, suceso: 'gesto' }] }), B({ entra: OESTE }, { dLin: 80 }), C({ entra: ESTE }, { dLin: 95 })],
        textos: { inicio: 'Un agente regula el cruce con los brazos extendidos. Te corta el paso: hay que pararse.', 'A:baja': 'Descansa los brazos, pero no se ha girado. Para A no ha cambiado nada.', 'B:entra': 'Siguen pasando B y C.', 'A:gesto': 'Ahora se gira y hace otra señal.', 'A:entra': 'Ya no le corta el paso. A sale.', fin: 'La orden vale hasta que el agente cambie de posición o haga otra señal. Bajar los brazos no es ninguna de las dos.' } },
      { n: 'Mal: arranca al verlo descansar', ok: false, espera: 'C:frenazo',
        actores: [A({ entra: SUR }, { dLin: 34, saltaAgente: true, cede: false, atento: false, paraEn: [{ dLin: 2.6, hasta: 8 }], avisos: [{ t: 6.3, suceso: 'baja' }] }), B({ entra: OESTE }, { dLin: 80 }), C({ entra: ESTE }, { dLin: 95 })],
        textos: { inicio: 'Un agente regula el cruce con los brazos extendidos. Te corta el paso: hay que pararse.', 'A:baja': 'El agente descansa los brazos. A cree que ya puede.', 'A:entra': 'Y arranca, sin ninguna señal nueva.', 'C:frenazo': 'C sí tenía paso y frena a fondo.', fin: 'Busca el gesto nuevo o el cambio de postura. Si no lo ves, espera.' } },
    ],
  },
  {
    id: 'LT-08', doc: 'LU-10', grupo: 'n_luces', corto: 'Dos semáforos seguidos', titulo: 'Giras en verde y hay otro semáforo rojo, con su línea', yo: 'A', dur: 26,
    cruce: { forma: 'cruz', carriles: 1, semaforo: { ciclo: [{ dur: 30, verde: [NORTE, SUR] }, { dur: 15, verde: [ESTE, OESTE] }] } }, norma: 'RGC anexo I, 4.2.a (rojo: antes del semáforo o de su línea); arts. 56.3 y 65.1', fuente: NOR,
    semCruce: [{ tipo: 'circular', brazo: ESTE, a: 24.6, b: -4.6, fondo: true, verde: [V_PASO] }, { tipo: 'circular', brazo: ESTE, a: 32, b: 4.6, verde: [V_PASO] }],
    pintadas: [...cebra(ESTE, 28.3, 3.3), { que: 'linea', brazo: ESTE, pts: [[24.9, -0.15], [24.9, -3.35]], ancho: 0.4 }, { que: 'linea', brazo: ESTE, pts: [[31.7, 0.15], [31.7, 3.35]], ancho: 0.4 }],
    mirada: { t: 6.6, pista: 'Otro rojo de cara a ti, con línea', donde: { x: 24.6, y: -4.6 }, conflicto: 'Una persona empieza a cruzar', falsas: ['El verde que ya has pasado', 'B, que viene de frente'], otros: ['Un coche sale marcha atrás', 'El de delante frena de golpe'] },
    variantes: [
      { n: 'Bien: se para otra vez', ok: true,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 24, paraEn: [{ dLin: LINEA2, hasta: V_PASO[0] + 0.5 }] }), PEATON8, B({ entra: ESTE }, { dLin: 60, paraEn: [{ dLin: 27.8, hasta: V_PASO[0] + 0.8 }] })],
        textos: { inicio: 'Tu semáforo está en verde y vas a girar a la derecha.', 'A:gira': 'Al girar aparece otro semáforo en rojo. Mira hacia ti y tiene su propia línea.', 'P:entra': 'A se para en esa línea. Es el del paso de peatones.', 'P:fuera': 'Han cruzado. Cuando se ponga verde, A sigue.', fin: '¿Repetición del primero o semáforo nuevo? Si tiene línea y todavía no has llegado a ella, es nuevo.' } },
      { n: 'Mal: «será el mismo de antes»', ok: false, espera: 'A:frenazo',
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 24, cedePie: false, reac: 0.6 }), PEATON8, B({ entra: ESTE }, { dLin: 60, paraEn: [{ dLin: 27.8, hasta: V_PASO[0] + 0.8 }] })],
        textos: { inicio: 'Tu semáforo está en verde y vas a girar a la derecha.', 'A:gira': 'Al girar ve otra luz roja. Cree que repite el semáforo que acaba de pasar.', 'A:frenazo': 'Una persona cruza con su verde. A frena a fondo.', fin: 'El verde de un cruce no vale para el siguiente semáforo, aunque estén a veinte metros.' } },
    ],
  },
  {
    id: 'LT-09', doc: 'TN-08', grupo: 'n_luces', corto: 'El morro del tranvía', titulo: 'Parar junto a la vía en curva: el tranvía ocupa más que los raíles', yo: 'A', dur: 24,
    via: { clase: 'calle', carriles: [2, 1], w: 3.2, vista: 80, encuadre: 34, curva: { u0: -22, u1: 26, radio: 30, lado: 'izq', clot: 8 }, linea: [[9999, 'continua']], separa: [[9999, 'continua']] }, norma: 'RGC art. 94.1.e (prohibido parar junto a los raíles si estorbas); art. 57.1.b', fuente: NOR,
    pintadas: VIA9, barrido: { de: 'T' }, mirada: { t: 3.5, pista: 'La zona pintada que ocupa el tranvía', donde: { x: -5.2, y: -23.6, alto: 0.3, r: 2.5 }, conflicto: 'El tranvía no puede esquivarte', falsas: ['El raíl queda a un metro', 'El otro sentido, vacío'], otros: ['El tranvía frena y se queda parado', 'Un peatón baja del tranvía'] },
    variantes: [
      { n: 'Bien: busca sitio más adelante', ok: true,
        actores: [Av({ u: -62, carril: 1, orilla: 0.35, vel: 30, plan: [{ cuando: { u: -20 }, haz: 'vel', v: 24, suceso: 'duda' }, { cuando: { u: 24 }, haz: 'para', u: 52 }] }), { ...TRANVIA9, plan: [marcaT({ u: 70 }, 'pasa')] }],
        textos: { inicio: 'Buscas dónde parar un momento. Por tu izquierda van los raíles.', 'A:duda': 'En la curva cabrías junto al raíl. Pero la zona pintada es lo que ocupa el tranvía al girar, y te rozaría.', 'A:para': 'A se para en la recta, donde el tranvía ya va derecho.', 'T:pasa': 'Y el tranvía pasa sin tocar a nadie.', fin: 'No midas hasta el raíl. En curva, el morro y la cola salen bastante más.' } },
      { n: 'Mal: mide hasta el raíl', ok: false, espera: 'T:atasco',
        actores: [Av({ u: -62, carril: 1, orilla: 0.35, vel: 30, plan: [{ cuando: { u: -40 }, haz: 'para', u: 6, suceso: 'mide' }] }), { ...TRANVIA9, plan: [{ haz: 'para', u: -4, dec: 1.3 }, marcaT({ t: 14 }, 'atasco')] }],
        textos: { inicio: 'Buscas dónde parar un momento. Por tu izquierda van los raíles.', 'A:mide': 'A ve un metro hasta el raíl y se para en plena curva.', 'T:para': 'El conductor del tranvía ve que no cabe y frena.', 'T:atasco': 'No puede rodearlo: toda la línea se queda esperando a que vuelva el dueño.', fin: 'Un tranvía no se aparta. Si dudas de si cabe, no pares ahí.' } },
    ],
  },
  {
    id: 'LT-10', doc: 'TN-09', grupo: 'n_luces', corto: 'No cabe la caravana', titulo: 'Tras la vía cabe el coche, pero no la caravana', yo: 'A', dur: 30,
    cruce: { forma: 'cruz', carriles: 1, flechas: false, semaforo: { ciclo: [{ dur: 21, verde: [NORTE, SUR] }, { dur: 14, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2, sinPoste: [ESTE, OESTE] } }, norma: 'RGC arts. 59.1 y 57.1.b; anexo I, 4.2.e y 4.4.2', fuente: NOR,
    semCruce: [{ tipo: 'franja', brazo: OESTE, a: 9.6, b: 4.8, luz: [[0, 'h'], [21, 'v'], [32, 'h']] }, { tipo: 'franja', brazo: ESTE, a: 9.6, b: 4.8, luz: [[0, 'h']] }],
    pintadas: [{ que: 'railes', brazo: ESTE, a0: -150, a1: 150, b: [-1.75, 1.75], catenaria: true, postes: [-120, -90, -60, -30, 30, 60, 90, 120], borde: 4.4 }], mirada: { t: 5, pista: 'Al otro lado hay sitio para uno', donde: { x: 1.75, y: 12 }, conflicto: 'La caravana, sobre los raíles', falsas: ['Está verde: pasa', 'El tranvía aún está lejos'], otros: ['El de delante, marcha atrás', 'La barrera baja sobre ti'] },
    variantes: [
      { n: 'Bien: espera a caber entero', ok: true,
        actores: [A({ entra: SUR }, { tipo: 'turismo_caravana', dLin: 34 }), ...COLA10(11), T({ entra: OESTE }, { dLin: 158, vel: v(28) })],
        textos: { inicio: 'Llevas caravana. Está verde, y al otro lado de la vía hay hueco para un coche.', 'A:noEntra': 'Para el coche sí, para la caravana no. A espera antes de los raíles, en verde.', 'A:entra': 'La cola avanza. Ahora cabe todo, y cruza sin pararse.', 'A:sale': 'Los raíles quedan libres.', fin: 'Con remolque, cuenta el conjunto entero. Un tranvía no puede rodearte.' } },
      { n: 'Mal: solo cuenta el coche', ok: false, espera: 'T:para',
        actores: [A({ entra: SUR }, { tipo: 'turismo_caravana', dLin: 34, bloquea: true, avisos: [{ t: 9, suceso: 'cruzada' }] }), ...COLA10(38), T({ entra: OESTE }, { dLin: 158, vel: v(28) })],
        textos: { inicio: 'Llevas caravana. Está verde, y al otro lado de la vía hay hueco para un coche.', 'A:entra': 'A ve el hueco y pasa.', 'A:cruzada': 'El coche cabe. La caravana se queda sobre los raíles.', 'T:para': 'Llega el tranvía, con su barra vertical, y se queda parado: no puede rodearla.', fin: 'Lo que llevas detrás también tiene que salir de la vía.' } },
    ],
  },
  {
    id: 'LT-11', doc: 'OB-02', grupo: 'n_luces', corto: 'Te para el operario', titulo: 'Semáforo en verde, pero el operario enseña el stop', yo: 'A', dur: 30,
    cruce: { forma: 'cruz', carriles: 1, semaforo: { ciclo: [{ dur: 40, verde: [NORTE, SUR] }, { dur: 15, verde: [ESTE, OESTE] }] } }, norma: 'RGC arts. 133.1 y 141.4; señal R-2 en la paleta', fuente: NOR,
    pintadas: [{ que: 'operario', brazo: SUR, en: [13.2, 4.6], mira: 0, cara: [[0, 'paso'], [2.6, 'stop'], [15.5, 'paso']] }, { que: 'operario', brazo: ESTE, en: [12.5, 4.7], mira: 0, cara: [[0, 'stop'], [6.4, 'paso'], [15, 'stop']] }], senales: [{ tipo: 'P-18', q: SUR, d: 34 }],
    mirada: { t: 3.6, pista: 'La paleta enseña un stop', donde: { x: 4.6, y: -13.2 }, conflicto: 'Va a salir un camión de la obra', falsas: ['Tu semáforo, en verde', 'C, que ya ha pasado'], otros: ['Un peatón va a cruzar la calle', 'El coche de detrás te adelanta'] },
    variantes: [
      { n: 'Bien: obedece la paleta', ok: true,
        actores: [A({ entra: SUR }, { dLin: 45, paraEn: [{ dLin: 5.6, hasta: 16.2 }], avisos: [{ t: 2.9, suceso: 'paleta' }] }), C({ entra: SUR }, { dLin: 18 }), K({ entra: ESTE }, { ...OBRA, dLin: 5.2, v0: 0, saltaRojo: true, paraEn: [{ dLin: 5.1, hasta: 7 }] })],
        textos: { inicio: 'Están recogiendo una obra. Tu semáforo está en verde y C pasa delante de ti.', 'A:paleta': 'El operario gira la paleta: stop. Va por delante del semáforo.', 'K:entra': 'A espera y sale el camión de la obra.', 'A:entra': 'La paleta da paso. A sigue.', fin: 'Quien regula la obra lleva su ropa y su paleta, y manda. La mano de un vecino, no.' } },
      { n: 'Mal: sigue al de delante', ok: false, espera: 'K:frenazo',
        actores: [A({ entra: SUR }, { dLin: 45, cede: false, atento: false, avisos: [{ t: 2.9, suceso: 'paleta' }] }), C({ entra: SUR }, { dLin: 18 }), K({ entra: ESTE }, { ...OBRA, dLin: 5.2, v0: 0, saltaRojo: true, paraEn: [{ dLin: 5.1, hasta: 3.7 }], reac: 0.4 })],
        textos: { inicio: 'Están recogiendo una obra. Tu semáforo está en verde y C pasa delante de ti.', 'A:paleta': 'El operario gira la paleta: stop. A solo mira a C y a la luz verde.', 'K:frenazo': 'El camión salía de la obra y tiene que frenar.', choque: 'No le da tiempo. Golpe.', fin: 'Que haya pasado el de delante no quiere decir que pases tú. Mira la paleta.' } },
    ],
  },
  {
    id: 'LT-12', doc: 'EX-01', grupo: 'n_luces', corto: 'La orden llega tarde', titulo: 'Examen: «la próxima a la derecha», con línea continua', yo: 'A', dur: 24,
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, senal: ['ceda', '', 'ceda', ''], flechas: false }, norma: 'RGC anexo I, marca M-2.1 (línea continua); arts. 74.1, 74.2 y 75', fuente: 'Norma y criterio de examen',
    pintadas: [{ que: 'linea', brazo: SUR, pts: [[9.6, 3.5], [44, 3.5]], ancho: 0.16 }, ...[15, 30].flatMap(a => [{ que: 'flecha', brazo: SUR, en: [a, 1.75], mov: ['recto'] }, { que: 'flecha', brazo: SUR, en: [a, 5.25], mov: ['recto', 'der'] }])],
    mirada: { t: 2, pista: 'Una continua te separa del carril de giro', donde: { x: 3.5, y: -22, alto: 0.4 }, conflicto: 'M va a tu derecha', falsas: ['El examinador manda: hay que girar', 'B espera en su ceda'], otros: ['M frena justo delante', 'Un peatón cruza la calle'] },
    variantes: [
      { n: 'Bien: sigue recto', ok: true,
        actores: [A({ entra: SUR, cEnt: 0, cSal: 0 }, { dLin: 60, avisos: [{ t: 1.2, suceso: 'orden' }] }), M({ entra: SUR, cEnt: 1, cSal: 1 }, { dLin: 63 }), B({ entra: ESTE }, { dLin: 34 })],
        textos: { inicio: 'Vas de examen por el carril izquierdo. A tu derecha, una moto.', 'A:orden': '«En la próxima, a la derecha.» Pero ya hay línea continua y la moto va al lado.', 'A:entra': 'A lo dice en voz alta y sigue recto por su carril.', fin: 'La continua no se cruza, aunque te pidan girar. Dilo y sigue. Pero lo que te pide el examinador se hace siempre que se pueda hacer bien.' } },
      { n: 'Mal: cruza la continua por obedecer', ok: false, espera: 'A:desvia',
        actores: [A({ entra: SUR, gira: 'der', cEnt: 1, lat: [[30, -3.5], [6, 0]] }, { dLin: 60, mira: false, ignora: ['M'], avisos: [{ t: 1.2, suceso: 'orden' }] }), M({ entra: SUR, cEnt: 1, cSal: 1 }, { dLin: 63 }), B({ entra: ESTE }, { dLin: 34 })],
        textos: { inicio: 'Vas de examen por el carril izquierdo. A tu derecha, una moto.', 'A:orden': '«En la próxima, a la derecha.» Pero ya hay línea continua y la moto va al lado.', 'A:desvia': 'A se cruza por encima de la línea, sin mirar.', choque: 'Golpe a la moto.', fin: 'La orden dice adónde ir, no que valga todo para llegar.' } },
      { n: 'Otra ocasión: te lo dicen con tiempo', ok: true,
        actores: [A({ entra: SUR, gira: 'der', cEnt: 1, lat: [[78, -3.5], [52, 0]] }, { dLin: 128, avisos: [{ t: 0.8, suceso: 'orden' }] }), M({ entra: SUR, cEnt: 1, cSal: 1 }, { dLin: 170 }), B({ entra: ESTE }, { dLin: 34 })],
        textos: { inicio: 'La misma calle, pero el cruce aún está lejos y la moto, muy atrás.', 'A:orden': '«En la próxima, a la derecha.»', 'A:desvia': 'La línea todavía es discontinua. Espejo, intermitente y cambio de carril.', 'A:gira': 'Gira desde el carril que toca.', fin: 'Con la misma orden y tiempo de sobra, se hace. Lo decide la calle, no la orden.' } },
    ],
  },
  {
    id: 'LT-13', doc: 'EX-03', grupo: 'n_luces', corto: 'Se cala girando', titulo: 'Se te cala el coche en mitad del giro', yo: 'A', dur: 26,
    cruce: { forma: 'cruz', carriles: 1, senal: ['ceda', '', 'ceda', ''] }, norma: 'RGC arts. 74.1, 75.1 y 58.1', fuente: 'Norma y prudencia',
    mirada: { t: 8, pista: 'B viene ya por el otro carril', donde: 'B', conflicto: 'Tu hueco se ha cerrado', falsas: ['El cuadro, con sus testigos', 'La calle a la que vas, libre'], otros: ['B se para para dejarte pasar', 'El de detrás te empuja'] },
    variantes: [
      { n: 'Bien: arranca y vuelve a mirar', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 26, paraEn: [{ dLin: -4.2, hasta: 12.6 }], avisos: [{ t: 5.6, suceso: 'cala' }, { t: 7.8, suceso: 'arranca' }] }), B({ entra: NORTE }, { dLin: 70, ignora: ['A'] })],
        textos: { inicio: 'Vas a girar a la izquierda. B viene de frente, todavía lejos.', 'A:cala': 'El coche se cala a medio giro. A pisa el freno y el embrague, sin prisas.', 'A:arranca': 'Ya está en marcha. Antes de moverse, vuelve a mirar: el hueco ya no está.', 'B:sale': 'Pasa B. No viene nadie más.', 'A:gira': 'A acaba el giro y deja libre el cruce.', fin: 'Se cala: freno, arranca, mira otra vez y sal. La mirada de antes ya no vale.' } },
      { n: 'Mal: arranca mirando el cuadro', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 26, cede: false, atento: false, ignora: ['B'], paraEn: [{ dLin: -4.2, hasta: 8.6 }], avisos: [{ t: 5.6, suceso: 'cala' }, { t: 7.8, suceso: 'arranca' }] }), B({ entra: NORTE }, { dLin: 70, ignora: ['A'], reac: 1 })],
        textos: { inicio: 'Vas a girar a la izquierda. B viene de frente, todavía lejos.', 'A:cala': 'El coche se cala a medio giro. A se agobia: gira la llave y mira el cuadro.', 'A:arranca': 'Arranca y suelta el embrague, sin levantar la vista.', choque: 'Golpe. B ya estaba ahí.', fin: 'Unos segundos parado bastan para que cambie todo. Mira de nuevo antes de moverte.' } },
    ],
  },
  {
    id: 'LT-14', doc: 'EX-07', grupo: 'n_luces', corto: 'Titubea en el ceda', titulo: 'El de delante arranca y se vuelve a parar', yo: 'A', dur: 26,
    cruce: { forma: 'cruz', carriles: 1, senal: ['', 'ceda', '', 'ceda'] }, norma: 'RGC arts. 54.1 y 58.1; señal R-1', fuente: NOR,
    mirada: { t: 9.6, pista: 'B se ha vuelto a parar delante de ti', donde: 'B', conflicto: 'Le das por detrás', falsas: ['El hueco de la izquierda', 'La calle de enfrente'], otros: ['El de detrás te da a ti', 'B da marcha atrás'] },
    variantes: [
      { n: 'Bien: primero B, luego el hueco', ok: true,
        actores: [A({ entra: SUR }, { dLin: 32, paraEn: [{ dLin: 12.2, hasta: 14 }] }), BTITUBEA, C({ entra: OESTE }, { dLin: 92 })],
        textos: { inicio: 'Un ceda. Delante de ti espera B. Por la izquierda viene C.', 'B:rueda': 'B empieza a rodar. A no se mueve todavía.', 'B:duda': 'B ve a C y se vuelve a parar.', 'B:entra': 'Pasa C y ahora B sale de verdad.', 'A:entra': 'A llega a la línea, mira su propio hueco y pasa.', fin: 'Dos miradas: delante, hasta que se haya ido; y luego a los lados.' } },
      { n: 'Mal: mira solo a la izquierda', ok: false,
        actores: [A({ entra: SUR }, { dLin: 32, ignora: ['B'], cede: false, modera: false, paraEn: [{ dLin: 12.2, hasta: 8 }] }), BTITUBEA, C({ entra: OESTE }, { dLin: 92 })],
        textos: { inicio: 'Un ceda. Delante de ti espera B. Por la izquierda viene C.', 'B:rueda': 'B empieza a rodar. A da por hecho que se va y gira la cabeza a la izquierda.', 'B:duda': 'B se vuelve a parar, pero A ya no lo mira.', choque: 'Golpe por detrás, a paso de persona.', fin: 'Es de los golpes más corrientes en los cedas. Hasta que B no se ha ido, no mires tu hueco.' } },
    ],
  },
];
