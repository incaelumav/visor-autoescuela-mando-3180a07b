// escenas_n_dosruedas.js — «Bicis y motos: segunda mirada» (BM-01…). Casos nuevos del 28/12/2026. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Salen de una propuesta de 200 casos (doc: su código allí); las normas están cotejadas con el BOE. Brazos: 0 este, 1 norte, 2 oeste, 3 sur. mirada: ver escenas_n_peatones.js.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, GRIS = 0x8a8f98, MORADO = 0x8a5fc7;
const ESTE = 0, NORTE = 1, SUR = 3, g = { grupo: 'n_dosruedas', yo: 'A' }, v = k => ({ llega: k, linea: k, cruza: k, sale: k });
const A = (dLin, x = {}, ruta = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, dLin, ruta: { entra: SUR, ...ruta }, ...x });
// ---------- BM-01: vía ciclista de dos sentidos en la acera de la derecha. Cada bici, por su derecha ----------
const porDetras = (dLin, x) => ({ id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, mira: false, dLin, vel: { anda: 15 }, ruta: { cruza: ESTE, lado: 'izq', a: 9.25, llega: 'frente', sigue: 'frente', antes: 60, despues: 60 }, ...x });
const deFrente = (dLin, x) => ({ id: 'D', nombre: 'Ciclista de frente', tipo: 'ciclista', color: NARANJA, mira: false, dLin, vel: { anda: 15 }, ruta: { cruza: ESTE, lado: 'der', a: 7.75, llega: 'frente', sigue: 'frente', antes: 60, despues: 60 }, ...x });

// ---------- calle o carretera recta (motor de tramos) ----------
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso }), quieto = (cuando, suceso) => ({ haz: 'para', ya: true, hasta: cuando, suceso });
const yo = (tipo, u, k, x) => ({ id: 'A', nombre: 'A (tú)', tipo, color: AZUL, u, v: k, vel: k, ...x }), coche = (id, x) => ({ id, nombre: id, tipo: 'turismo', color: GRIS, ...x }), ciclo = (id, x) => ({ id, nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, ...x });
const fila = (pref, carril, us, x = {}) => us.map((u, i) => coche(pref + (i + 1), { carril, u, color: [GRIS, BLANCO, 0x7a2f2a, 0x33475f][i % 4], ...x }));
const COLORES = { DOBLE: { forma: 'cruz', carriles: 1, rc: 3, senal: ['ceda', '', 'ceda', ''], biciDoble: ESTE }, S45: [{ tipo: 'S-45', q: ESTE, d: -0.3 }, { tipo: 'S-45', q: ESTE, d: -4.5, sale: true }], T30: { tipo: 'R-301', texto: '30', q: SUR, d: 34 } }, { DOBLE, S45, T30 } = COLORES;
// ---------- BM-02 ----------
const GIRO2 = { ordenes: [{ en: -26, v: 18 }, { en: 6, v: 25 }], vel: { llega: 27, giro: 12, sale: 25 } }, SIGUE2 = () => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, dLin: 62, vel: v(27), ruta: { entra: SUR } });
const C2 = porDetras(30, { ruta: { cruza: ESTE, lado: 'izq', a: 9.25, llega: 'frente', sigue: 'frente', antes: 60, despues: 82 } }), E2 = porDetras(43, { id: 'E', nombre: 'Otra ciclista', color: MORADO });
// ---------- BM-03 ----------
const BICI3 = x => ciclo('C', { u: -26, v: 16, vel: 16, ...x }), PITA3 = plan => coche('B', { color: ROJO, u: -64, v: 26, vel: 26, plan }), D3 = coche('D', { color: NARANJA, sentido: -1, u: 74, v: 28, vel: 28 });
// ---------- BM-04 ----------
const PATIN4 = x => ({ id: 'K', nombre: 'Patinete', tipo: 'patinete', color: NARANJA, dLin: 34, ruta: { entra: SUR, gira: 'izq', cEnt: 0, intDesde: 26 }, vel: { llega: 18, linea: 12, giro: 10, sale: 18 }, avisos: [{ t: 2, suceso: 'avisa' }], ...x });
// ---------- BM-06: sale de un garaje; por la acera llega un niño en bici con su madre a pie ----------
const enLinea = (id, a, color = GRIS) => ({ id, nombre: 'Coche aparcado', tipo: 'turismo', color, ruta: { fijo: { brazo: SUR, a, b: 5.9, sentido: 'llega' } } });
const PORACERA = (a, b, ...pasos) => ({ libre: { brazo: SUR, a, b, sentido: 'llega', quedaParado: true, pasos } }), ND = { id: 'H', nombre: 'Niño en bici', tipo: 'ciclista', modelo: 'nino', color: ROJO }, MD = { id: 'M', nombre: 'Madre', tipo: 'peaton', modelo: 'adulto2', color: MORADO };
const NINO6 = { ...ND, mira: false, ruta: PORACERA(44, 9, { m: 11.5, v: 7 }, { m: 22, v: 7, suceso: 'pasa2' }) }, MADRE6 = { ...MD, mira: false, ruta: PORACERA(47.5, 9.75, { m: 37, v: 6.6 }) }, NINO6M = { ...ND, atento: false, mira: false, ruta: PORACERA(44, 9, { m: 9.6, v: 7 }, { m: 0.5, v: 3, suceso: 'frena2' }) }, MADRE6M = { ...MD, atento: false, mira: false, ruta: PORACERA(47.5, 9.75, { m: 10.6, v: 6.6 }) };
// ---------- BM-07: el remolque de la bici ----------
const REMOLQUE = x => ({ id: 'C', nombre: 'Ciclista con remolque', tipo: 'ciclista', color: VERDE, mira: false, dLin: 24, vel: { anda: 10 }, tira: { que: 'remolque', d: 1.75 }, ruta: { cruza: ESTE, lado: 'izq', a: 9.25, llega: 'frente', sigue: 'frente', antes: 60, despues: 60 }, ...x });
// ---------- BM-08 y BM-09: el arcén de las motos ----------
const ARRANCA = [quieto({ t: 6 }), { haz: 'vel', v: 14 }], LENTA = { v: 0, vel: 14, hueco0: 3, distancia: 1, plan: ARRANCA };
const ASOMA = coche('X', { nombre: 'X', color: NARANJA, carril: 1, u: 24, v: 0, vel: 12, plan: [quieto({ t: 6 }), { haz: 'vel', v: 12 }, marca({ t: 9.4 }), { haz: 'carril', orilla: 2.5, int: true, cede: false, avisa: 0.6, dur: 2.2, suceso: 'asoma' }, { cuando: { t: 14 }, haz: 'carril', a: 1, cede: false, dur: 2 }] });
const COLA8 = [...fila('Q', 1, [-38, -29, -20, -11, -2, 7, 15.5, 33, 42], LENTA).map(q => q.u === -2 ? { ...q, plan: [quieto({ t: 9.5 }), { haz: 'vel', v: 14 }] } : q), ASOMA, ...fila('R', 2, [-41, -32, -23, -14, -5, 4, 13, 22, 31, 40], LENTA)];
const CICLOMOTOR = { id: 'K', nombre: 'Ciclomotor', tipo: 'ciclomotor', color: NARANJA, carril: 'arcen', orilla: 0.62, u: -34, v: 17, vel: 17 };
// ---------- BM-11: la cola y el coche que no afloja ----------
const COLA11 = fila('Q', 1, [12, 19, 26, 33], { parado: true }), DETRAS11 = coche('B', { color: ROJO, u: -128, v: 38, vel: 38, atento: false, plan: [{ cuando: { u: -10.4 }, haz: 'para', u: 6.4, suceso: 'frenaTarde' }] });
// ---------- BM-12: el cinturón ----------
const APARCADOS12 = [coche('P1', { carril: 'aparca', u: -6.6, parado: true }), coche('P2', { carril: 'aparca', u: -13.2, parado: true, color: BLANCO }), coche('P3', { carril: 'aparca', u: 22, parado: true })], BICI12 = x => ciclo('L', { u: -49.5, orilla: 0.8, v: 18, vel: 18, ...x });
// ---------- BM-13: «pare donde pueda» ----------
const PASO13 = [-1.1, 1.1].map(u => ({ que: 'linea', pts: [[u, -3.4], [u, 3.4]], ancho: 0.5, trazo: [0.5, 0.5] })), FILA13 = fila('P', 'aparca', [-27, -20.5, -14, -7.5, 7.5, 14], { parado: true, nombre: 'Coche aparcado' }).concat(coche('P7', { nombre: 'Coche aparcado', carril: 'aparca', u: 37, parado: true }));
const BICI13 = x => ({ id: 'L', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, camino: [[0, 9.4], [0, -9]], vel: 9, cuando: { t: 12.8 }, ...x });

export const GRUPOS_N_DOSRUEDAS = [{ id: 'n_dosruedas', nombre: 'Bicis y motos: segunda mirada' }];
export const ESCENAS_N_DOSRUEDAS = [
  { id: 'BM-01', doc: 'CI-01', ...g, corto: 'Carril bici doble', titulo: 'Giras a la derecha y el carril bici tiene dos sentidos', dur: 30,
    cruce: { forma: 'cruz', carriles: 1, rc: 3, senal: ['ceda', '', 'ceda', ''], biciDoble: ESTE }, senales: [{ tipo: 'R-301', texto: '30', q: SUR, d: 34 }, { tipo: 'S-45', q: ESTE, d: -0.3 }, { tipo: 'S-45', q: ESTE, d: -4.5, sale: true }],
    pintadas: [{ que: 'seto', brazo: NORTE, pts: [[9.5, -5.4], [46, -5.4]], alto: 1.65, ancho: 1.1 }],
    norma: 'RGC arts. 64.2.a y b, y 74.1', fuente: 'Norma',
    mirada: { t: 5, pista: 'una bici detrás del seto', donde: 'D', conflicto: 'Viene de frente por el carril bici y cruzará cuando creas que ya puedes girar.', falsas: ['el ceda el paso de la otra calle', 'la señal de 30'], otros: ['Está parada detrás del seto y te va a dejar pasar para que gires', 'Sale del carril bici y se pone delante de ti, en tu mismo carril'] },
    variantes: [
      { n: 'Bien: mira los dos sentidos', ok: true,
        actores: [A(44, { ordenes: [{ en: -26, v: 18 }, { en: 6, v: 25 }], vel: { llega: 27, giro: 12, sale: 25 } }, { gira: 'der' }), porDetras(32), deFrente(42)],
        textos: { inicio: 'A va a girar a la derecha. Al lado hay un carril bici con dos sentidos.', 'A:cedePeaton': 'Por detrás llega una bici. A señaliza, afloja y la deja pasar.', 'C:entra': 'Ya pasa. Pero A no arranca detrás de ella: mira también hacia delante.', 'D:entra': 'Detrás del seto venía otra, en sentido contrario.', 'D:sale': 'Nadie por ningún lado: A termina el giro.', fin: 'Antes de cortar un carril bici se mira a los dos lados: por el espejo y por delante.' } },
      { n: 'Mal: gira al pasar la primera', ok: false, espera: 'D:frenazo',
        actores: [A(44, { ordenes: [{ en: -26, v: 18 }, { en: 6, v: 25 }], vel: { llega: 27, giro: 12, sale: 25 }, ignoraPie: ['D'] }, { gira: 'der' }), porDetras(32), deFrente(42)],
        textos: { inicio: 'A va a girar a la derecha. Al lado hay un carril bici con dos sentidos.', 'A:cedePeaton': 'Por detrás llega una bici. A la ve por el espejo y la deja pasar.', 'C:entra': '«Ya está», piensa A, y arranca mirando todavía al espejo.', 'D:frenazo': 'De frente venía otra bici. Tiene que frenar en seco para no darle.', fin: 'La segunda bici también tenía prioridad. Un seto junto al carril bici puede tapar a quien viene.' } },
    ] },
  { id: 'BM-02', doc: 'CI-02', ...g, corto: 'Tras la esquina', titulo: 'Detrás de la esquina hay un paso de bicis: ¿dónde esperas?', dur: 32,
    cruce: DOBLE, senales: [T30, ...S45],
    norma: 'RGC arts. 59.1, 64.2.b y 74.1', fuente: 'Norma',
    mirada: { t: 5, pista: 'dos bicis por el carril bici', donde: 'C', conflicto: 'Cruzarán justo detrás de la esquina, y entre el paso y la avenida no cabe tu coche.', falsas: ['el ceda el paso de la otra calle', 'la señal de 30'], otros: ['Se paran en la esquina para dejarte pasar, y el de detrás te pita para que salgas', 'Un coche sale de la avenida, entra en tu calle y no cabéis los dos en el cruce'] },
    variantes: [
      { n: 'Bien: espera recto, sin girar', ok: true,
        actores: [A(44, { ...GIRO2, paraEn: [{ dLin: 0.8, hasta: 12.4 }] }, { gira: 'der' }), C2, E2, SIGUE2()],
        textos: { inicio: 'A va a girar a la derecha. Justo detrás de la esquina cruza un carril bici.', 'C:entra': 'Vienen dos bicis. A no empieza el giro: espera recto en su carril, donde se le ve.', 'C:sale': 'Ha pasado la primera. Falta la segunda.', 'E:sale': 'Paso libre y sitio al otro lado: ahora gira de una vez.', fin: 'Antes de girar, mira si cabes entre la esquina y el paso. Si no cabes, espera fuera.' } },
      { n: 'Mal: gira y se queda a medias', ok: false, espera: 'A:estorba',
        actores: [A(44, { ...GIRO2, avisos: [{ t: 10.4, suceso: 'estorba' }] }, { gira: 'der' }), C2, E2, SIGUE2()],
        textos: { inicio: 'A va a girar a la derecha. Justo detrás de la esquina cruza un carril bici.', 'A:gira': 'De la avenida no viene nadie. A empieza el giro.', 'A:estorba': 'Tiene que parar por las bicis y no cabe: la cola se queda atravesada en la avenida, delante de B.', fin: 'Dejó pasar a las bicis, sí, pero esperó donde estorba. No entres si no vas a poder salir.' } },
    ] },
  { id: 'BM-03', doc: 'CI-03', ...g, corto: 'Bici por la calzada', titulo: 'Hay carril bici y el ciclista va por la calzada', dur: 34, cerca: 15,
    via: { clase: 'calle', carriles: 1, w: 3.5, vmax: 30, vista: 70, encuadre: 18, bici: { lado: 1, ancho: 1.8 } },
    norma: 'RGC arts. 153.1, 153.4, 85.4 y 110.1', fuente: 'Norma',
    mirada: { t: 3, pista: 'una bici en el centro del carril', donde: 'C', conflicto: 'Va por donde puede ir. El carril bici es preferente, pero aquí nada lo hace obligatorio.', falsas: ['el carril bici vacío', 'el coche que pita detrás'], otros: ['Va a girar a la derecha sin avisar. Por eso se ha puesto en el centro del carril.', 'Se apartará al carril bici en cuanto te oiga, porque está obligada a ir por él.'] },
    variantes: [
      { n: 'Bien: a cinco metros y luego adelanta', ok: true, cola: 4,
        actores: [yo('turismo', -46, 24, { hueco0: 6, distancia: 0.4, plan: [marca({ t: 2.4 }, 've'), { haz: 'adelanta', a: 'C', lateral: 1.6, vel: 26, avisa: 1.4, vuelve: 5, despues: 26 }] }), BICI3(), PITA3([marca({ t: 5 }, 'pita')]), D3],
        textos: { inicio: 'Al lado hay un carril bici, pero un ciclista va por la calzada.', 'A:ve': 'Puede hacerlo: sin la señal redonda azul de la bici, el carril bici no es obligatorio.', 'B:pita': 'B pita desde atrás. A no se deja empujar: sigue a cinco metros de la bici.', 'A:saleAdelantar': 'Ya no viene nadie de frente. Se abre y deja metro y medio.', 'A:adelantado': 'Vuelve a su sitio.', fin: 'El carril bici es preferente, no obligatorio. La distancia con el ciclista sí es obligatoria siempre.' } },
      { n: 'Mal: lo empuja hacia el carril bici', ok: false, espera: 'C:aparta', cola: 5,
        actores: [yo('turismo', -46, 24, { hueco0: 1.3, distancia: 0.12, reac: 0.2, plan: [marca({ t: 2.4 }, 've'), marca({ t: 7.4 }, 'pita')] }), BICI3({ plan: [{ cuando: { t: 9 }, haz: 'carril', orilla: 1.35, int: false, cede: false, dur: 2, suceso: 'aparta' }] }), PITA3([marca({ t: 5 }, 'pita')]), D3],
        textos: { inicio: 'Al lado hay un carril bici, pero un ciclista va por la calzada.', 'A:ve': '«Que se vaya a su carril», piensa A.', 'B:pita': 'B pita desde atrás.', 'A:pita': 'A se pega a la rueda del ciclista y pita también.', 'C:aparta': 'El ciclista se asusta y se aparta de golpe hacia el bordillo.', fin: 'Empujar con el coche no enseña normas: tira a la gente. Cinco metros detrás, y a esperar.' } },
      { n: 'Otra ocasión: aquí sí es obligatorio', ok: true, cola: 4, vial: [{ que: 'senal', u: -38, s: 1, tipos: ['R-407a'] }],
        actores: [yo('turismo', -46, 24, { hueco0: 6, distancia: 0.4, plan: [marca({ t: 2.4 }, 've'), { haz: 'adelanta', a: 'C', lateral: 1.6, vel: 26, avisa: 1.4, vuelve: 5, despues: 26 }] }), BICI3(), PITA3([marca({ t: 5 }, 'pita')]), D3],
        textos: { inicio: 'La misma calle, ahora con la señal redonda azul de la bici.', 'A:ve': 'Aquí el ciclista sí debería ir por el carril bici. Es cosa suya, no un permiso para ti.', 'A:saleAdelantar': 'A hace lo mismo que antes: espera su momento y deja metro y medio.', fin: 'Que otro incumpla no te quita tus obligaciones: la distancia es la misma.' } },
    ] },
  { id: 'BM-04', doc: 'CI-05', ...g, corto: 'Brazo del patinete', titulo: 'El patinete de delante saca el brazo izquierdo', dur: 30,
    cruce: { forma: 'cruz', carriles: 1, senal: ['ceda', '', 'ceda', ''] }, senales: [T30],
    norma: 'RGC arts. 84.1, 84.2 y 109', fuente: 'Norma; Prudencia',
    mirada: { t: 4, pista: 'el brazo izquierdo estirado', donde: 'K', conflicto: 'Va a girar a la izquierda: cruzará justo por donde querrías adelantar.', falsas: ['el ceda el paso de la otra calle', 'la señal de 30'], otros: ['Te está dando paso con el brazo: puedes adelantarla por la izquierda', 'Se va a parar a la derecha, junto a la acera, y te deja el carril libre'] },
    variantes: [
      { n: 'Bien: se queda detrás', ok: true,
        actores: [A(62, { vel: v(26), ordenes: [{ en: -38, v: 16.5 }, { en: 2, v: 26 }], avisos: [{ t: 5.6, suceso: 'sigue' }] }), PATIN4()],
        textos: { inicio: 'Delante de A va un patinete eléctrico por la calzada.', 'K:avisa': 'Estira el brazo izquierdo, afloja y mira atrás: va a girar.', 'A:sigue': 'A no se pone a su lado. Se queda detrás, con distancia.', 'K:gira': 'Gira con calma, sin nadie encima.', 'A:sale': 'Hueco libre: A sigue recto.', fin: 'El brazo dice adónde va, no que puedas pasar. Junto a un cruce, detrás.' } },
      { n: 'Mal: lo toma por un «pasa»', ok: false, espera: 'A:clava',
        actores: [A(62, { vel: v(26), ignora: ['K'], avisos: [{ t: 8.2, suceso: 'clava' }], paraEn: [{ dLin: 0.4, desde: 7.9, hasta: 12 }] }, { lat: [[26, 0], [13, -2.7], [-6, -2.7], [-26, 0]] }), PATIN4({ ignora: ['A'] })],
        textos: { inicio: 'Delante de A va un patinete eléctrico por la calzada.', 'K:avisa': 'Estira el brazo izquierdo. «Me deja pasar», entiende A.', 'A:desvia': 'Se abre para adelantarlo, ya casi en el cruce.', 'A:clava': 'El patinete gira justo por ahí. A clava los frenos.', fin: 'Con el brazo avisaba de su giro. Antes de adelantar, mira si el de delante ha avisado de que se va a tu lado.' } },
    ] },
  { id: 'BM-05', doc: 'CI-06', ...g, corto: 'Patinete y túnel', titulo: 'Vas en patinete y llegas a un túnel de la ciudad', dur: 34, urbana: true,
    via: { clase: 'calle', carriles: 1, w: 3.5, vmax: 50, vista: 80, encuadre: 20, tunel: { u0: 8, u1: 78, alto: 5.5 }, bici: { lado: 1, ancho: 2 }, senales: [{ tipo: 'S-5', u: -14, s: 1 }] },
    norma: 'RGC art. 38.4.c. Si la vía ciclista admite patinetes lo dice la ordenanza', fuente: 'Norma',
    mirada: { t: 3, pista: 'el carril bici junto a la calzada', donde: { u: 0, der: 4.5 }, conflicto: 'Es la única parte del túnel por la que puede ir un patinete.', falsas: ['la señal de túnel', 'el coche de detrás'], otros: ['Una bici sale del túnel por la calzada y se te echa encima', 'Se acaba dentro del túnel y hay que volver a la calzada'] },
    variantes: [
      { n: 'Bien: entra por la vía ciclista', ok: true,
        actores: [yo('patinete', -44, 20, { plan: [marca({ t: 2 }, 've'), { cuando: { u: -26 }, haz: 'carril', a: 'bici', avisa: 1.2, dur: 2.2, suceso: 'cambia2' }, marca({ u: 9 }, 'dentro')] }), coche('B', { color: ROJO, u: -84, v: 40, vel: 40 })],
        textos: { inicio: 'A va en patinete por la calzada. Delante hay un túnel.', 'A:ve': 'Por la calzada de un túnel no puede ir. Al lado sigue la vía ciclista, abierta a patinetes.', 'A:cambia2': 'Mira, avisa y se cambia antes de la boca.', 'A:dentro': 'Dentro, siempre por la vía ciclista y con las luces puestas.', fin: 'Si el túnel no tiene vía ciclista que admita patinetes, toca dar un rodeo o ir a pie por donde se pueda.' } },
      { n: 'Mal: entra por la calzada', ok: false, espera: 'A:dentro',
        actores: [yo('patinete', -44, 20, { plan: [marca({ t: 2 }, 've'), marca({ u: 9 }, 'dentro')] }), coche('B', { color: ROJO, u: -84, v: 40, vel: 40 })],
        textos: { inicio: 'A va en patinete por la calzada. Delante hay un túnel.', 'A:ve': '«Hay carril bici, así que los patinetes pueden pasar», piensa. Y sigue por la calzada.', 'A:dentro': 'Entra en el túnel con los coches. Está prohibido.', 'B:pegado': 'B se lo encuentra a 20 en la penumbra y tiene que quedarse detrás.', fin: 'Que haya una vía ciclista al lado no te abre la calzada. En un túnel, solo por la vía ciclista.' } },
    ] },
  { id: 'BM-06', doc: 'CI-09', ...g, corto: 'Niño en la acera', titulo: 'Sales de un garaje y por la acera viene un niño en bici', dur: 32, durMin: 12, urbana: true,
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: ['ceda', '', 'ceda', ''] }, marcas: [{ tipo: 'garaje', brazo: SUR, a: 30, boca: 3.4, fondo: 3.4, largo: 8 }, { tipo: 'vado', brazo: SUR, a: 30, ancho: 3.6 }],
    norma: 'RGC arts. 152.1, 153.2, 72.1 y 72.2. La acera, para menores de 12, solo si la ordenanza lo permite', fuente: 'Norma; ordenanza municipal',
    mirada: { t: 3, pista: 'un niño en bici por la acera', donde: 'H', conflicto: 'Va más rápido que quien anda y desde el garaje se ve tarde.', falsas: ['los coches aparcados', 'la calzada vacía'], otros: ['Se bajará de la bici al ver que sale un coche del garaje', 'Un coche aparcado arranca y te tapa la salida del garaje'] },
    variantes: [
      { n: 'Bien: mira la acera a los dos lados', ok: true,
        actores: [A(0, { v0: 0, ruta: { libre: { brazo: ESTE, a: 16, b: -30, sentido: 'llega', pasos: [{ m: 3, v: 4, int: 'der' }, { m: 4, v: 5, int: 'der', mira: true, finMira: true, suceso: 'cruzaAcera' }, { m: 11.25, giro: -90, v: 12, int: 'der', mira: true, finMira: true, suceso: 'sale' }, { m: 14, v: 30 }] } } }), NINO6, MADRE6, enLinea('K1', 17), enLinea('K2', 38.5, VERDE)],
        textos: { inicio: 'En esta ciudad la ordenanza deja a los menores de 12 años ir en bici por la acera, con un adulto a pie. A sale de un garaje.', 'H:pasa2': 'A se para en la puerta y mira a los dos lados. Llega un niño en bici con su madre.', 'A:cruzaAcera': 'Han pasado los dos. A cruza la acera muy despacio.', 'A:sale': 'Nadie en la calle: sale.', fin: 'En la acera también puede haber bicis. Se cruza a paso de persona y mirando a los dos lados.' } },
      { n: 'Mal: «por la acera no van bicis»', ok: false, espera: 'H:frena2',
        actores: [A(0, { v0: 0, mira: false, ruta: { libre: { brazo: ESTE, a: 16, b: -30, sentido: 'llega', quedaParado: true, pasos: [{ m: 0.25, v: 1 }, { m: 2.75, v: 8, hasta: 1.7 }, { m: 2.6, v: 9, suceso: 'cruzaAcera' }] } } }), NINO6M, MADRE6M, enLinea('K1', 17), enLinea('K2', 38.5, VERDE)],
        textos: { inicio: 'En esta ciudad la ordenanza deja a los menores de 12 años ir en bici por la acera, con un adulto a pie. A sale de un garaje.', 'A:cruzaAcera': 'No ve peatones y sale. «Por la acera no van bicis».', 'H:frena2': 'El niño se encuentra el coche cruzado y frena con los pies.', fin: 'Aquí sí podía ir. Y aunque no pudiera, quien sale del garaje es quien espera.' } },
    ] },
  { id: 'BM-07', doc: 'CI-10', ...g, corto: 'Bici con remolque', titulo: 'La bici ya ha pasado; su remolque, no', dur: 30,
    cruce: DOBLE, senales: [T30, ...S45],
    norma: 'RGC arts. 64.2.b y 74.1', fuente: 'Norma',
    mirada: { t: 7.6, pista: 'algo bajo detrás de la bici', donde: 'C', conflicto: 'Lleva un remolque con un niño, y pasa por debajo de tu línea de visión.', falsas: ['la rueda trasera de la bici', 'la señal de 30'], otros: ['La bici frena de golpe porque se le ha enganchado algo en la rueda', 'Es una bolsa que arrastra la bici, y se va a soltar delante de ti'] },
    variantes: [
      { n: 'Bien: espera al remolque', ok: true,
        actores: [A(38, { ...GIRO2, paraEn: [{ dLin: -2.6, hasta: 12.4 }] }, { gira: 'der' }), REMOLQUE({ avisos: [{ t: 9.9, suceso: 'cola' }] })],
        textos: { inicio: 'A va a girar a la derecha. Por el carril bici llega una bici.', 'A:cedePeaton': 'A la deja pasar.', 'C:cola': 'La bici ya ha salido, pero arrastra un remolque muy bajo. A lo busca con la mirada.', 'A:sale': 'Ha pasado todo. A termina el giro.', fin: 'Una bici puede ser más larga de lo que parece. Mira hasta el final del conjunto.' } },
      { n: 'Mal: arranca tras la rueda', ok: false, espera: 'A:clava',
        actores: [A(38, { ...GIRO2, ignoraPie: ['C'], paraEn: [{ dLin: -2.6, hasta: 9.3 }, { dLin: -3.9, desde: 9.9, hasta: 14.5 }], avisos: [{ t: 10.1, suceso: 'clava' }] }, { gira: 'der' }), REMOLQUE()],
        textos: { inicio: 'A va a girar a la derecha. Por el carril bici llega una bici.', 'C:entra': 'A la deja pasar.', 'A:clava': 'Ve pasar la rueda de atrás y arranca. Detrás venía el remolque, con un niño dentro.', fin: 'Se quedó a un palmo. Lo que va bajo y pegado al capó no se ve: hay que buscarlo antes de arrancar.' } },
      { n: 'Otra ocasión: desde una furgoneta', ok: true,
        actores: [A(38, { tipo: 'furgo', color: BLANCO, nombre: 'A (tú), furgoneta', ...GIRO2, paraEn: [{ dLin: -1.9, hasta: 12.6 }] }, { gira: 'der' }), REMOLQUE({ avisos: [{ t: 9.9, suceso: 'cola' }] })],
        textos: { inicio: 'El mismo cruce, ahora en una furgoneta alta.', 'A:cedePeaton': 'Desde arriba se ve lejos, pero lo que está pegado al morro se ve peor.', 'C:cola': 'Por eso A espera más atrás: así ve pasar también el remolque.', 'A:sale': 'Termina el giro.', fin: 'Cuanto más alto vas, más se esconde lo que hay delante del capó. Deja más sitio.' } },
    ] },
  { id: 'BM-08', doc: 'MO-01', ...g, corto: 'El atasco se mueve', titulo: 'Vas en moto por el arcén y el atasco empieza a rodar', dur: 28, cerca: 34,
    via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 110, encuadre: 22, arcen: 2.5, arcenMotos: { u0: -110 } },
    norma: 'RGC art. 36.3 (en vigor desde el 1/10/2026)', fuente: 'Norma',
    mirada: { t: 6.8, pista: 'los coches parados empiezan a moverse', donde: 'X', conflicto: 'Se acabó el permiso del arcén, y ahora cualquiera puede asomarse.', falsas: ['el cartel de las motos', 'los que siguen parados delante'], otros: ['El arcén se estrecha más adelante y ya no cabe ni una moto', 'Un coche averiado ocupa el arcén y tienes que volver al carril'] },
    variantes: [
      { n: 'Bien: vuelve al carril', ok: true, cola: 4,
        actores: [yo('moto', -58, 26, { carril: 'arcen', plan: [marca({ t: 1.6 }, 'va'), { cuando: { t: 6.4 }, haz: 'vel', v: 9, suceso: 'afloja' }, { cuando: { t: 7.8 }, haz: 'carril', a: 1, avisa: 1.6, cede: false, dur: 2.4, suceso: 'vuelve2' }, { haz: 'vel', v: 15 }] }), ...COLA8],
        textos: { inicio: 'Autovía parada y tramo señalizado: aquí las motos pueden ir por el arcén.', 'A:va': 'A va despacio, a menos de 30.', 'A:afloja': 'La fila empieza a rodar. El arcén ya no vale.', 'A:vuelve2': 'Intermitente, busca un hueco que le dejan y vuelve al carril, sin meterse a la fuerza.', fin: 'El arcén es solo para cuando el tráfico está detenido. Si se mueve, aunque sea despacio, vuelve.' } },
      { n: 'Mal: sigue por el arcén', ok: false, espera: 'A:frenazo', cola: 4,
        actores: [yo('moto', -58, 26, { carril: 'arcen', reac: 0.9, plan: [marca({ t: 1.6 }, 'va'), marca({ t: 6.4 }, 'sigue2')] }), ...COLA8],
        textos: { inicio: 'Autovía parada y tramo señalizado: aquí las motos pueden ir por el arcén.', 'A:va': 'A va despacio, a menos de 30.', 'A:sigue2': 'La fila empieza a rodar. «Nadie llega a 30, sigo».', 'X:asoma': 'Un coche se asoma al arcén.', 'A:frenazo': 'A tiene que frenar a fondo.', fin: 'Con el tráfico en marcha, los coches se mueven de lado y nadie espera una moto por el arcén.' } },
    ] },
  { id: 'BM-09', doc: 'MO-02', ...g, corto: 'Ciclomotor en el arcén', titulo: 'Vas en moto por el arcén y delante hay un ciclomotor', dur: 26, cerca: 34,
    via: { clase: 'convencional', carriles: 1, vmax: 90, vista: 100, encuadre: 22, arcen: 2.2, arcenMotos: { u0: -110 } },
    norma: 'RGC arts. 36.3 y 36.5', fuente: 'Norma',
    mirada: { t: 3, pista: 'un ciclomotor en el arcén', donde: 'K', conflicto: 'Va más despacio que tú y a su lado no cabe otra moto.', falsas: ['la fila de coches parados', 'el cartel de las motos'], otros: ['Va a salir del arcén y a ponerse delante de los coches', 'Se le para el motor y se queda en medio del arcén'] },
    variantes: [
      { n: 'Bien: detrás y con margen', ok: true, cola: 3,
        actores: [yo('moto', -66, 27, { carril: 'arcen', hueco0: 5, distancia: 1, plan: [marca({ t: 2 }, 've'), { cuando: { t: 3.4 }, haz: 'vel', v: 16, suceso: 'afloja' }, marca({ t: 12 }, 'sigue2')] }), CICLOMOTOR, ...fila('Q', 1, [-46, -37, -28, -19, -10, -1, 8, 17, 26, 35, 44], { parado: true })],
        textos: { inicio: 'Carretera con la fila parada. El arcén está señalizado para motos.', 'A:ve': 'Delante va un ciclomotor, más lento.', 'A:afloja': 'No hay sitio para dos. A baja la velocidad y se queda detrás.', 'A:sigue2': 'Va a su ritmo, con distancia para frenar.', fin: 'El arcén es de uno en uno. Si alguien va más despacio, mandan su ritmo y su seguridad.' } },
      { n: 'Mal: se pone en paralelo', ok: false, espera: 'A:pasaCerca', cola: 10,
        actores: [yo('moto', -66, 27, { carril: 'arcen', atento: false, plan: [marca({ t: 2 }, 've'), { cuando: { t: 3.4 }, haz: 'carril', orilla: -0.62, int: false, cede: false, dur: 1.4 }] }), CICLOMOTOR, ...fila('Q', 1, [-46, -37, -28, -19, -10, -1, 8, 17, 26, 35, 44], { parado: true })],
        textos: { inicio: 'Carretera con la fila parada. El arcén está señalizado para motos.', 'A:ve': 'Delante va un ciclomotor, más lento. «Quepo».', 'A:pasaCerca': 'Se mete entre el ciclomotor y los coches, sin sitio para ninguno de los dos.', fin: 'En el arcén no se circula en paralelo. Un pequeño movimiento del otro y acabáis los dos en el suelo.' } },
    ] },
  { id: 'BM-10', doc: 'MO-05', ...g, corto: 'Tu casco también ocupa', titulo: 'Curva a la izquierda: la rueda en tu carril y el casco en el otro', dur: 24, lado: 'F',
    via: { clase: 'convencional', carriles: 1, w: 3.5, arcen: 1.2, vmax: 90, vista: 120, encuadre: 22, curva: { u0: -30, u1: 60, radio: 72, lado: 'izq', clot: 24 }, senales: [{ tipo: 'P-13b', u: -96, s: 1 }] },
    norma: 'RGC arts. 31, 45 y 46.1.h. La posición en el carril es técnica de conducción', fuente: 'Norma; consejo de conducción',
    mirada: { t: 5, pista: 'una furgoneta de frente, en plena curva', donde: 'B', conflicto: 'Al inclinar, la cabeza se va hacia el eje, y de frente viene una furgoneta.', falsas: ['la huella de la rueda', 'la señal de curva'], otros: ['La rueda de atrás patina en la línea y la moto se va hacia el arcén', 'El de detrás se acerca demasiado y te va a adelantar en plena curva'] },
    variantes: [
      { n: 'Bien: deja margen también al cuerpo', ok: true,
        actores: [yo('moto', -92, 62, { orilla: 0.45, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 55, suceso: 'afloja' }, marca({ u: -4 }, 'dentro'), marca({ cerca: ['B', 14] }, 'cruce2')] }), coche('B', { nombre: 'B', tipo: 'furgo', color: BLANCO, sentido: -1, u: 146, v: 62, vel: 62, orilla: -0.35 })],
        textos: { inicio: 'Vas en moto. Curva a la izquierda y de frente viene una furgoneta.', 'A:afloja': 'Ajustas la velocidad en la recta y te colocas hacia la derecha del carril.', 'A:dentro': 'Al inclinar, tu cabeza se acerca al eje. Con este margen sigue en tu lado.', 'A:cruce2': 'La furgoneta pasa sin que nadie se acerque a nadie.', fin: 'En moto, tu sitio en la curva no es el de la rueda: es el del casco y los hombros.' } },
      { n: 'Mal: solo mira la rueda', ok: false, espera: 'A:roza',
        actores: [yo('moto', -92, 62, { orilla: -1.2, atento: false, plan: [marca({ t: 1.4 }, 'eje'), marca({ u: -4 }, 'dentro'), marca({ cerca: ['B', 14] }, 'roza')] }), coche('B', { nombre: 'B', tipo: 'furgo', color: BLANCO, sentido: -1, u: 146, v: 62, vel: 62, orilla: -0.35 })],
        textos: { inicio: 'Vas en moto. Curva a la izquierda y de frente viene una furgoneta.', 'A:eje': 'Vas junto al eje. «La rueda no pisa la línea».', 'A:dentro': 'Inclinas, y el casco pasa por encima de la línea.', 'A:roza': 'La furgoneta te pasa a un palmo de la cabeza.', fin: 'La rueda estaba en su carril y tú no. Antes de la curva a la izquierda, aléjate del eje.' } },
    ] },
  { id: 'BM-11', doc: 'MO-08', ...g, corto: 'Mira atrás al parar', titulo: 'Te paras con la moto y el coche de detrás no afloja', dur: 26, cerca: 40,
    via: { clase: 'calle', carriles: 1, w: 4.6, vmax: 50, vista: 80, encuadre: 18, senales: [{ tipo: 'R-301', texto: '50', u: -70, s: 1 }] },
    norma: 'RGC arts. 53.1 y 54.1. Dejar una salida es un consejo de conducción', fuente: 'Norma; consejo de conducción',
    mirada: { t: 5.6, pista: 'un coche rápido en el espejo', donde: 'B', conflicto: 'Tú ya frenas y él no: puede que no haya visto la cola ni a ti.', falsas: ['la fila de coches parados', 'la señal de 50'], otros: ['Va a cambiar de carril para salir por el próximo ramal', 'El de delante arranca y te quedas solo en el carril'] },
    variantes: [
      { n: 'Bien: frena pronto y deja salida', ok: true,
        actores: [yo('moto', -46, 40, { orilla: 0.2, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 18, suceso: 'afloja' }, { haz: 'para', u: 3.4, hasta: { t: 9.6 } }, { haz: 'carril', orilla: 1.7, int: false, cede: false, dur: 1.6, suceso: 'aparta' }, { haz: 'vel', v: 9 }, { haz: 'para', u: 11.4 }] }), DETRAS11, ...COLA11],
        textos: { inicio: 'Vas en moto y delante hay una cola parada.', 'A:afloja': 'Frenas pronto y con suavidad, para que la luz avise a quien viene detrás.', 'A:para': 'Paras lejos del último, con una marcha metida y mirando el espejo.', 'A:aparta': 'El de detrás no afloja. Avanzas al hueco que habías dejado al lado de la cola.', 'B:para': 'Él se detiene donde estabas tú.', fin: 'Al parar en moto se mira atrás. El sitio que dejas delante es tu salida.' } },
      { n: 'Mal: pegado al de delante', ok: false, espera: 'choque',
        actores: [yo('moto', -46, 40, { plan: [marca({ t: 1.4 }, 'nada'), { haz: 'para', u: 8 }, { haz: 'para', ya: true }] }), DETRAS11, ...COLA11],
        textos: { inicio: 'Vas en moto y delante hay una cola parada.', 'A:nada': 'Apuras y frenas al final.', 'A:para': 'Te paras pegado al paragolpes, sin mirar el espejo.', choque: 'El de detrás frena tarde y te da un empujón. No tenías por dónde salir.', fin: 'Pegado al de delante no hay escapatoria. Deja sitio, frena pronto y vigila el espejo.' } },
    ] },
  { id: 'BM-12', doc: 'EX-04', ...g, corto: 'El hueco ha caducado', titulo: 'Miras, avisas, se engancha el cinturón… y llega una bici', dur: 26, cerca: 40,
    via: { clase: 'calle', carriles: 1, vista: 60, encuadre: 16, vmax: 30, aparca: { u0: -34, u1: 34 } },
    norma: 'RGC arts. 72.1, 72.3 y 109', fuente: 'Norma',
    mirada: { t: 7, pista: 'una bici que antes no estaba', donde: 'L', conflicto: 'Tu mirada es de hace cinco segundos. En ese rato ha llegado alguien.', falsas: ['el intermitente encendido', 'el coche aparcado delante'], otros: ['La bici está aparcada junto al bordillo y no se va a mover de ahí', 'El coche de delante da marcha atrás y te cierra la salida del hueco'] },
    variantes: [
      { n: 'Bien: vuelve a mirar', ok: true,
        actores: [yo('turismo', 0, 0, { carril: 'aparca', vel: 22, plan: [quieto({ t: 1.8 }), { haz: 'luces', que: 'izq', suceso: 'avisa2' }, quieto({ t: 4 }), quieto({ t: 7.6 }, 'cinturon'), quieto({ libre: { carril: 1, det: 26, del: 9 } }, 'mira2'), { haz: 'carril', a: 1, cede: false, avisa: 0, suceso: 'sale2' }] }), ...APARCADOS12, BICI12()],
        textos: { inicio: 'A está aparcado y va a salir.', 'A:avisa2': 'Intermitente, espejo y mirada atrás. No viene nadie.', 'A:cinturon': 'El cinturón se engancha. Pierde unos segundos en colocarlo.', 'A:mira2': 'Antes de moverse vuelve a mirar. Ahora sí viene una bici: la deja pasar.', 'A:sale2': 'Libre de verdad: sale.', fin: 'Una mirada caduca en segundos. La que cuenta es la de justo antes de mover el coche.' } },
      { n: 'Mal: sale con la mirada vieja', ok: false, espera: 'L:frenazo',
        actores: [yo('turismo', 0, 0, { carril: 'aparca', vel: 12, plan: [quieto({ t: 1.8 }), { haz: 'luces', que: 'izq', suceso: 'avisa2' }, quieto({ t: 4 }), quieto({ t: 7.6 }, 'cinturon'), { haz: 'carril', a: 1, cede: false, avisa: 0, dur: 3, suceso: 'sale2' }] }), ...APARCADOS12, BICI12()],
        textos: { inicio: 'A está aparcado y va a salir.', 'A:avisa2': 'Intermitente, espejo y mirada atrás. No viene nadie.', 'A:cinturon': 'El cinturón se engancha. Pierde unos segundos en colocarlo.', 'A:sale2': 'Ya está. Como había mirado, sale.', 'L:frenazo': 'La bici estaba al lado y frena en seco.', fin: 'El intermitente seguía puesto, pero el hueco ya no estaba. Se vuelve a mirar siempre.' } },
    ] },
  { id: 'BM-13', doc: 'EX-06', ...g, corto: 'Pare donde pueda', titulo: '«Pare donde pueda», y el primer hueco es un paso de bicis', dur: 30, cerca: 40,
    via: { clase: 'calle', carriles: 1, vista: 70, encuadre: 18, vmax: 30, aparca: { u0: -34, u1: 42 }, senales: [{ tipo: 'S-45', u: -3.4, s: 1 }, { tipo: 'S-45', u: 3.4, s: -1 }] }, pintadas: PASO13,
    norma: 'RGC arts. 90 y 94.1.b', fuente: 'Norma; examen práctico',
    mirada: { t: 3.4, pista: 'cuadros blancos pintados en el suelo', donde: { u: 0, der: 2 }, conflicto: 'Es un paso para bicis. El hueco está libre porque ahí no se puede parar.', falsas: ['los coches aparcados', 'la prisa por obedecer'], otros: ['Es un sitio para carga y descarga. Se puede parar unos minutos.', 'Son las marcas de una obra ya acabada. No significan nada.'] },
    variantes: [
      { n: 'Bien: para veinte metros después', ok: true,
        actores: [yo('turismo', -50, 24, { plan: [marca({ t: 1.8 }, 'oye'), marca({ u: -16 }, 'descarta'), { cuando: { u: 4 }, haz: 'vel', v: 14 }, { cuando: { u: 9 }, haz: 'carril', a: 'aparca', avisa: 1.6, cede: false, dur: 3, suceso: 'entra2' }, { haz: 'para', u: 27.5 }] }), ...FILA13, BICI13()],
        textos: { inicio: 'Examen práctico. A va por una calle con coches aparcados.', 'A:oye': '«Pare donde pueda». A busca un sitio, sin prisa.', 'A:descarta': 'El primer hueco es un paso de bicis: ahí no.', 'A:entra2': 'Más adelante hay sitio. Espejo, intermitente y se arrima.', 'A:para': 'Queda bien parado y sin estorbar.', fin: '«Donde pueda» quiere decir donde esté permitido. Tardar veinte metros más no es desobedecer.' } },
      { n: 'Mal: para en el primer hueco', ok: false, dur: 21, espera: 'L:llega',
        actores: [yo('turismo', -50, 24, { plan: [marca({ t: 1.8 }, 'oye'), { cuando: { u: -26 }, haz: 'vel', v: 11 }, { cuando: { u: -9 }, haz: 'carril', a: 'aparca', avisa: 1, cede: false, dur: 2.2, suceso: 'entra2' }, { haz: 'para', u: 1.6 }, { haz: 'para', ya: true }] }), ...FILA13, BICI13({ camino: [[0, 12.4], [0, 8.4]]})],
        textos: { inicio: 'Examen práctico. A va por una calle con coches aparcados.', 'A:oye': '«Pare donde pueda». A quiere obedecer ya.', 'A:entra2': 'Se mete en el primer hueco que ve.', 'A:para': 'Ha parado encima del paso de bicis.', 'L:llega': 'Llega un ciclista y se encuentra el paso tapado.', fin: 'La orden no cambia las normas. En un paso de peatones o de bicis no se para, ni un momento.' } },
    ] },
];
