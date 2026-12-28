// escenas_n_peatones.js — «Peatones: segunda mirada» (PC-01…). Casos nuevos del 28/12/2026. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Salen de una propuesta de 200 casos (doc: su código allí); las normas están cotejadas con el BOE (Reglamento General de Circulación, vigente desde el 1/10/2026).
// Sobre cruces.js (brazos: 0 este, 1 norte, 2 oeste, 3 sur) menos PC-04, que va en una calle recta (tramos.js). mirada: la pista que hay que ver (modo «primera mirada»).
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, MORADO = 0x8a5fc7, AMBAR = 0xe8a20c;
const SUR = 3, CEDA = ['ceda', '', 'ceda', ''], g = { grupo: 'n_peatones', yo: 'A' };
const v = k => ({ llega: k, linea: k, cruza: k, sale: k });
const A = (dLin, x = {}, ruta = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, dLin, ruta: { entra: SUR, cEnt: 0, ...ruta }, ...x });
const aPie = (id, nombre, x, ruta) => ({ id, nombre, tipo: 'peaton', color: NARANJA, ruta: { cruza: SUR, lado: 'der', ...ruta }, ...x });
const enLinea = (id, a, color = GRIS, tipo = 'turismo', sentido = 'llega') => ({ id, nombre: tipo === 'furgo' ? 'Furgoneta aparcada' : 'Coche aparcado', tipo, color, ruta: { fijo: { brazo: SUR, a, b: (sentido === 'sale' ? -1 : 1) * (tipo === 'furgo' ? 6.25 : 6.35), sentido } } });
const S13 = [{ tipo: 'S-13', q: SUR, d: -0.3 }, { tipo: 'S-13', q: SUR, d: -4.5, sale: true }], A30 = d => ({ tipo: 'R-301', texto: '30', q: SUR, d });

// ---------- PC-01: la furgoneta aparcada antes del paso, en batería (así, desde lejos, se ve por debajo lo que hay al otro lado) ----------
const enBateria = (id, a, color, tipo = 'turismo') => ({ id, nombre: tipo === 'furgo' ? 'Furgoneta aparcada' : 'Coche aparcado', tipo, color, ruta: { fijo: { brazo: 0, a: tipo === 'furgo' ? 6.2 : 5.3, b: -a, sentido: 'llega' } } });
const PC01 = [{ ...enBateria('F', 15.8, BLANCO, 'furgo'), alza: 0.15 }, enBateria('K1', 57, VERDE), enBateria('K2', 60, GRIS), enLinea('K3', 26, NARANJA, 'turismo', 'sale'), enLinea('K4', 38, GRIS, 'turismo', 'sale')];
const PLAZAS = [{ tipo: 'bateria', brazo: SUR, cortes: [14.2, 17.4, 20.4, 23.4, 26.4, 29.4, 32.4, 35.4, 38.4, 41.4, 44.4] }];
// camina pegada al costado de la furgoneta: el cuerpo no se ve y los pies, por debajo, sí
const andando = { id: 'P', nombre: 'Peatona', tipo: 'peaton', color: NARANJA, mira: false, vel: { anda: 4.4 }, avisos: [{ t: 3, suceso: 'pies' }] };
const viene = { ...andando, dLin: 3, ruta: { camina: SUR, enPaso: true, pts: [[14.3, 14], [14.2, 6.2], [11.9, 5], [11.9, -9.4], [11.9, -40]] } };
const seVa = { ...andando, dLin: 0, vel: { anda: 3.4 }, ruta: { camina: SUR, pts: [[14.2, 4.5], [14.3, 11.4], [16, 13], [23.5, 13], [24.5, 13.6]] } };
// ---------- PC-02: una familia cruza la plataforma única ----------
// van juntos y, ya al otro lado, tuercen hacia el cruce: cada uno por su línea (b = a qué distancia del eje tuerce), sin cruzarse entre ellos
const uno = (id, nombre, modelo, color, a, b, dLin) => ({ id, nombre, tipo: 'peaton', modelo, color, mira: false, dLin, vel: { anda: 3.6 }, ruta: { camina: SUR, pts: [[a, -9], [a, b], [a - 14, b]] } });
const FAMILIA = d => [uno('M', 'Madre', 'adulto2', MORADO, 26, 6.6, d), uno('N', 'Niña', 'nina', ROJO, 25.35, 5.95, d + 0.15), uno('P', 'Padre', 'adulto3', VERDE, 27.4, 8, d + 0.7), uno('H', 'Niño', 'nino', NARANJA, 26.75, 7.3, d + 0.55)];
// ---------- PC-03: uno te cede con la mano y otro cruza ----------
const cede = (t0, t1, hasta) => aPie('P', 'Peatón', { modelo: 'adulto3', mira: false, dLin: 0.05, v0: 0, pasaTu: [t0, t1], paraEn: [{ dLin: 0.05, hasta }], avisos: [{ t: t0 + 0.4, suceso: 'gesto' }] }, { a: 9.4, llega: 'frente', sigue: 'fuera', antes: 3, despues: 14 });
const otro = dLin => aPie('Q', 'Peatona', { color: MORADO, mira: false, dLin, vel: { anda: 4.6 } }, { lado: 'izq', a: 11.3, llega: 'fuera', sigue: 'fuera', antes: 14, despues: 14 });
// ---------- PC-04: mantenimiento en la calle ----------
const K = { id: 'K', nombre: 'Mantenimiento', tipo: 'conservacion', color: AMBAR, u: 6, der: 2.75, parado: true, averiado: true };
const OBRERO = [{ t: 0, modelo: 'adulto3', color: 0x24405e, chaleco: true, vel: 3, camino: [[11.4, 3.3], [10.7, 3.1]], hacia: 0 }];

export const GRUPOS_N_PEATONES = [{ id: 'n_peatones', nombre: 'Peatones: segunda mirada' }];
export const ESCENAS_N_PEATONES = [
  { id: 'PC-01', doc: 'PT-01', ...g, corto: 'Pies bajo la furgoneta', titulo: 'Unos pies se mueven por debajo de una furgoneta aparcada', dur: 30,
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: CEDA, pasos: [SUR] }, marcas: PLAZAS, senales: [...S13, A30(40)],
    norma: 'RGC arts. 46.1.a, 46.1.b y 65.1.a', fuente: 'Norma; Prudencia',
    mirada: { t: 3.4, pista: 'unos pies por debajo de la furgoneta', donde: 'P', conflicto: 'Va hacia el paso y la furgoneta la tapa: saldrá justo cuando llegues.', falsas: ['los coches aparcados enfrente', 'la señal de 30'] },
    variantes: [
      { n: 'Bien: afloja al ver los pies', ok: true,
        actores: [A(62, { vel: v(28), ordenes: [{ en: -28, v: 13 }, { en: 2, v: 28 }] }), viene, ...PC01],
        textos: { inicio: 'Calle a 30 con un paso de peatones. Antes del paso hay una furgoneta aparcada.', 'P:pies': 'Por debajo se ven unos pies que van hacia el paso. A todavía no ve a nadie, pero ya afloja.', 'A:cedePeaton': 'Llega despacio a la esquina de la furgoneta. Ahí está.', 'A:entra': 'Ya ha dejado libre su lado. A sigue despacio.', fin: 'Unos pies bajo un vehículo son una persona entera. Si van hacia el paso, frena ya: no esperes a verle la cara.' } },
      { n: 'Mal: espera a verla entera', ok: false, espera: 'A:frenazo',
        actores: [A(62, { vel: v(30), veA: 11.5, reac: 0.4, ordenes: [{ en: 6, v: 20 }] }), viene, ...PC01],
        textos: { inicio: 'Calle a 30 con un paso de peatones. Antes del paso hay una furgoneta aparcada.', 'P:pies': 'Por debajo se mueven unos pies. A los ve y piensa: «cuando salga, freno».', 'A:frenazo': 'Sale. A ya está encima y frena a fondo.', fin: 'Los pies avisaban desde lejos. Quien espera a ver el cuerpo entero frena a última hora.' } },
      { n: 'Otra ocasión: los pies se alejan', ok: true,
        actores: [A(62, { vel: v(28), ordenes: [{ en: -28, v: 20 }, { en: 2, v: 28 }] }), seVa, ...PC01],
        textos: { inicio: 'La misma calle, el mismo paso y la misma furgoneta.', 'P:pies': 'También hay unos pies, pero estos van hacia atrás: se alejan del paso.', 'A:entra': 'A ha aflojado un poco, ha mirado las dos aceras y sigue sin pararse.', fin: 'Se mira hacia dónde van los pies. Si se alejan y el paso está vacío, no hace falta parar.' } },
    ] },
  { id: 'PC-02', doc: 'PT-07', ...g, corto: 'Plataforma única', titulo: 'Calle sin bordillos: cruza una familia y no hay paso pintado', dur: 34, limite: 20,
    cruce: { forma: 'cruz', carriles: 1, w: 3, plataforma: true }, senales: [{ tipo: 'S-47', q: SUR, d: 46 }],
    norma: 'RGC arts. 50.1.a, 46.1.a y 121.1; señal S-47', fuente: 'Norma',
    mirada: { t: 2.2, pista: 'una familia que va a cruzar', donde: 'M', conflicto: 'Cruzarán por aquí mismo: en esta calle no hace falta paso pintado.', falsas: ['que falte el paso de cebra', 'los árboles de la acera'] },
    variantes: [
      { n: 'Bien: pasan ellos primero', ok: true,
        actores: [A(62, { vel: { llega: 18, linea: 12, cruza: 12, sale: 18 }, reac: 0.2, hastaAcera: true, ordenes: [{ en: -38, v: 12 }, { en: 0, v: 18 }] }), ...FAMILIA(3.4)],
        textos: { inicio: 'Calle sin bordillos: la acera y la calzada están al mismo nivel. Es zona de coexistencia y el máximo es 20.', 'A:cedePeaton': 'Una familia cruza por el medio. No hay paso pintado, ni falta que hace: A los deja pasar.', 'A:para': 'Se detiene lejos de ellos, sin meterles prisa.', 'H:sale': 'Han llegado al otro lado. A sigue despacio.', fin: 'En la zona de coexistencia el peatón va primero en toda la calle. Y 20 es el máximo: con gente cerca, menos.' } },
      { n: 'Mal: «no hay paso de cebra»', ok: false, espera: 'A:noCedePeaton',
        actores: [A(62, { vel: v(20), cedePie: 'nunca' }), ...FAMILIA(2.6)],
        textos: { inicio: 'Calle sin bordillos: la acera y la calzada están al mismo nivel. Es zona de coexistencia y el máximo es 20.', 'M:entra': 'Una familia empieza a cruzar. A busca un paso de cebra, no lo ve y no afloja.', 'M:frenazo': 'La madre los frena a todos en mitad de la calle.', fin: 'A no pasaba de 20 y aun así lo hizo mal. Aquí no se busca un paso pintado: se mira a la gente.' } },
    ] },
  { id: 'PC-03', doc: 'PT-10', ...g, corto: 'El gesto de «pasa»', titulo: 'Un peatón te dice «pasa tú»… y otro ya está cruzando', dur: 30,
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA, pasos: [SUR] }, senales: [...S13, A30(32)],
    norma: 'RGC arts. 65.1.a, 46.1.b y 18.1', fuente: 'Norma',
    mirada: { t: 4.4, pista: 'alguien llega por la otra acera', donde: 'Q', conflicto: 'Va a cruzar desde la izquierda mientras miras a quien te hace el gesto.', falsas: ['la mano del peatón', 'la señal del paso'] },
    variantes: [
      { n: 'Bien: mira las dos aceras', ok: true,
        actores: [A(48, { vel: v(28), ignoraPie: ['P'], ordenes: [{ en: -26, v: 16 }, { en: 1, v: 26 }] }), cede(2.8, 7.4, 17), otro(7)],
        textos: { inicio: 'Paso de peatones sin semáforo. A la derecha, un peatón espera para cruzar.', 'P:gesto': 'Le hace un gesto con la mano: «pasa tú». A no acelera: mira también la otra acera.', 'Q:entra': 'Por la izquierda cruza otra persona. El gesto no hablaba por ella.', 'A:para': 'A se detiene y la deja pasar.', 'A:entra': 'El paso está vacío y el primero sigue cediendo: ahora sí pasa.', fin: 'Un gesto solo dice lo que hará quien lo hace. El paso se mira entero, de acera a acera.' } },
      { n: 'Mal: el gesto le vale por todo el paso', ok: false, espera: 'A:frenazo',
        actores: [A(48, { vel: v(28), ignoraPie: ['P'], cedePie: false, veA: 8.2, reac: 0.3, ordenes: [{ en: -26, v: 24 }, { en: 1, v: 26 }] }), cede(2.8, 7.4, 17), otro(3.6)],
        textos: { inicio: 'Paso de peatones sin semáforo. A la derecha, un peatón espera para cruzar.', 'P:gesto': 'Le hace un gesto con la mano: «pasa tú». A le da las gracias y sigue, mirándolo a él.', 'A:frenazo': 'Por la izquierda ya cruzaba otra persona. A frena a fondo.', fin: 'Quien cede con la mano cede lo suyo. No sabe quién viene detrás, ni manda en el paso.' } },
    ] },
  { id: 'PC-04', doc: 'OB-08', ...g, corto: 'Mantenimiento en la calle', titulo: 'Furgoneta de mantenimiento en tu carril: metro y medio y a 10', dur: 34, mide88: true,
    via: { clase: 'calle', carriles: 1, w: 3.5, vmax: 30, vista: 70, encuadre: 30, senales: [{ tipo: 'R-301', texto: '30', u: -46, s: 1 }] },
    vial: [{ que: 'senal', u: -24, s: 1, tipos: ['P-18'], obra: true }, { que: 'conos', pts: [[-1.2, 3.3], [0.6, 2.4], [2.4, 1.75]], cada: 2 }, { que: 'conos', pts: [[9.6, 1.75], [13.2, 1.9], [14.6, 3.2]], cada: 2 }], gente: OBRERO,
    norma: 'RGC arts. 88.1 (en vigor desde el 1/10/2026) y 88.2', fuente: 'Norma',
    mirada: { t: 2, pista: 'la luz ámbar de la furgoneta parada', donde: 'K', conflicto: 'Ocupa parte de tu carril y hay alguien trabajando al lado.', falsas: ['la señal de 30', 'el carril contrario vacío'] },
    variantes: [
      { n: 'Bien: a 10 y separado', ok: true, cola: 5,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, u: -62, vel: 29, hueco0: 9, plan: [{ cuando: { u: -34 }, haz: 'vel', v: 10, suceso: 'afloja' }, { haz: 'adelanta', a: 'K', lateral: 1.7, vel: 9.5, avisa: 1.6, vuelve: 4, despues: 29 }] }, K],
        textos: { inicio: 'Calle a 30. Una furgoneta de mantenimiento, con su luz ámbar, ocupa parte del carril de A.', 'A:afloja': 'A ve la luz y baja a 10. No viene nadie de frente.', 'A:saleAdelantar': 'Avisa y se abre, aunque tenga que pisar el otro carril.', 'A:alLado': 'Pasa a metro y medio, por si el operario se mueve.', 'A:adelantado': 'Vuelve a su carril y recupera los 30.', fin: 'Junto a un servicio de mantenimiento parado en la calzada: metro y medio y 20 km/h menos que el límite. En una calle de 30, a 10.' } },
      { n: 'Mal: se separa, pero a 30', ok: false, espera: 'A:pasaRapido', cola: 4,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, u: -62, vel: 29.5, atento: false, plan: [{ cuando: { u: -30 }, haz: 'adelanta', a: 'K', lateral: 1.7, vel: 29.5, avisa: 1.4, vuelve: 5 }] }, K],
        textos: { inicio: 'Calle a 30. Una furgoneta de mantenimiento, con su luz ámbar, ocupa parte del carril de A.', 'A:saleAdelantar': 'A avisa y se separa bien, pero no levanta el pie: «voy a 30, es el límite».', 'A:pasaRapido': 'Pasa junto al operario a 30.', fin: 'Separarse es la mitad. Hay que bajar 20 km/h respecto al límite: en esta calle, a 10.' } },
      { n: 'Otra ocasión: viene uno de frente', ok: true, cola: 5,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, u: -62, vel: 29, hueco0: 9, plan: [{ cuando: { u: -34 }, haz: 'vel', v: 10, suceso: 'afloja' }, { haz: 'adelanta', a: 'K', lateral: 1.7, vel: 9.5, avisa: 1.6, vuelve: 4, despues: 29 }] }, K, { id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, sentido: -1, u: 62, vel: 28 }],
        textos: { inicio: 'La misma furgoneta, pero ahora de frente viene B.', 'A:afloja': 'A baja la velocidad igual que antes.', 'A:esperaFrente': 'Con B en su carril no queda metro y medio: A espera detrás.', 'A:saleAdelantar': 'Ha pasado B. A avisa, se abre y pasa a 10.', 'A:adelantado': 'Vuelve a su carril.', fin: 'Si no caben el metro y medio y el que viene, se espera. El obstáculo está en tu lado.' } },
    ] },
];
