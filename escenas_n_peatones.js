// escenas_n_peatones.js — «Peatones: segunda mirada» (PC-01…). Casos nuevos del 28/12/2026. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Salen de una propuesta de 200 casos (doc: su código allí); las normas están cotejadas con el BOE (Reglamento General de Circulación, vigente desde el 1/10/2026).
// Sobre cruces.js (brazos: 0 este, 1 norte, 2 oeste, 3 sur) menos PC-04, que va en una calle recta (tramos.js). mirada: la pista que hay que ver (modo «primera mirada»).
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, MORADO = 0x8a5fc7, OSCURO = 0x22242a, AMBAR = 0xe8a20c;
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

// ---------- PC-05: la fila del colegio cruza en dos tandas ----------
const enFila = (id, nombre, modelo, color, d, x) => ({ id, nombre, tipo: 'peaton', modelo, color, mira: false, dLin: d, vel: { anda: 3.8 }, ruta: { camina: SUR, pts: [[26, 12], [26, -6], [33, -7.4], [60, -7.4]] }, ...x });
const COLEGIO = (d, frena) => [enFila('M', 'Monitora', 'adulto2', VERDE, d), enFila('N1', 'Niña', 'nina', ROJO, d + 1.1), enFila('N2', 'Niño', 'nino', AZUL, d + 2), enFila('N3', 'Niña', 'nina', MORADO, d + 2.9), enFila('N4', 'Niño', 'nino', NARANJA, d + 7.2, frena && { paraEn: [{ dLin: 0.25, hasta: 14.5 }], avisos: [{ t: 9.9, suceso: 'seClava' }] }), enFila('N5', 'Niña', 'nina', VERDE, d + 8.1, frena && { paraEn: [{ dLin: 1.2, hasta: 14.6 }] }), enFila('W', 'Monitor', 'adulto3', NARANJA, d + 9.2, frena && { paraEn: [{ dLin: 2.2, hasta: 14.7 }] })];
// ---------- Lo que se repite en las escenas de calle recta ----------
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const enVia = (u, k, x) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, u, v: k, vel: k, ...x });
const deFrente = (u, k = 24) => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, sentido: -1, u, v: k, vel: k });
// ---------- PC-06: la rampa del autobús da a una isleta estrecha y A pasa por el otro lado ----------
const ISLA6 = { que: 'isleta', pts: [[-9, 3.2], [15, 3.2], [15, 5.2], [-9, 5.2]], alto: 0.15 };
const BUS6 = { id: 'B', nombre: 'Autobús', tipo: 'bus', color: ROJO, u: 2, der: 1.75, parado: true, luz: 'der', rampa: { x: 0, saca: [0.5, 2.3], quita: [40, 42] } };
const SILLA = x => ({ id: 'S', nombre: 'Persona en silla de ruedas', tipo: 'silla_ruedas', color: VERDE, camino: [[2, 2.2], [2, 4.45], [2.9, 4.75], [4.2, 4.5], [13, 4.2]], vel: 2.2, cuando: { t: 3 }, dentro: 'B', ...x });
// ---------- PC-07: el carro de la compra todavía sobresale de la isleta ----------
const REFUGIO = [[8.7, 4.9], [17, 12.3]].map(([a, z]) => ({ que: 'isleta', brazo: SUR, pts: [[a, 0.8], [a, -0.8], [z, -0.8], [z, 0.8]], alto: 0.15 }));
const conCarro = (mete, avisos) => ({ id: 'P', nombre: 'Persona con carro', tipo: 'peaton', modelo: 'mayora', color: MORADO, mira: false, dLin: 2.4, vel: { anda: 3.4 }, tira: { que: 'carro', d: 0.95, mete }, avisos, paraEn: [{ dLin: -5.6, hasta: 14.5 }], ruta: { cruza: SUR, lado: 'der', a: 10.5, llega: 'fuera', sigue: 'fuera', antes: 10, despues: 14 } });
// ---------- PC-08: el mercado ----------
const vende = d => ({ id: 'V', nombre: 'Vendedor', tipo: 'peaton', modelo: 'adulto5', color: OSCURO, mira: false, dLin: d, vel: { anda: 3.2 }, tira: { que: 'perchero', d: -1.15 }, ruta: { camina: SUR, pts: [[24, 7.6], [24, -5.2], [24.1, -7.4]] } });
const clienta = d => ({ id: 'Q', nombre: 'Clienta', tipo: 'peaton', modelo: 'adulto6', color: NARANJA, mira: false, dLin: d, vel: { anda: 3.6 }, ruta: { camina: SUR, pts: [[25, 7.6], [24.8, -5.2], [27, -6.4], [44, -6.4]] } });
const FURGO8 = x => A(36, { tipo: 'furgo', color: BLANCO, nombre: 'A (tú), furgoneta', vel: { llega: 9, linea: 9, cruza: 12, sale: 20 }, v0: 9, ...x });
// ---------- PC-09: la valla echa a la gente a la calzada a la salida de una curva ----------
const P09 = { id: 'P', nombre: 'Peatona', tipo: 'peaton', modelo: 'adulto2', color: MORADO, u: -4, der: 2.9, v: 4, vel: 4 };
// ---------- PC-10: la recogida de basura ----------
const BASURA = x => ({ id: 'K', nombre: 'Camión de basura', tipo: 'rigido', color: VERDE, u: 13, der: 2, basura: true, luz: 'emerg', parado: true, ...x });
const OP1 = { id: 'Y', nombre: 'Operario', tipo: 'peaton', modelo: 'adulto3', color: AMBAR, camino: [[6.6, 3.9], [7.45, 2.75]], vel: 3, estribo: true, chaleco: true, cuando: { t: 0.4 } };
const OP2 = { id: 'X', nombre: 'Otro operario', tipo: 'peaton', modelo: 'adulto5', color: AMBAR, camino: [[6.6, -4.2], [6.6, 0], [7.45, 1.05]], vel: 4, estribo: true, chaleco: true, cuando: { t: 3.6 } };
// ---------- PC-12 y PC-13: semáforos ----------
const VERDE_EN = t => ({ ciclo: [{ dur: 20, verde: [0, 2] }, { dur: 28, verde: [1, SUR] }], ambar: 3, despeje: 2, t0: 20 - t });
const AMBAR_EN = t => ({ ciclo: [{ dur: 28, verde: [1, SUR] }, { dur: 15, verde: [0, 2] }], ambar: 3, despeje: 1, t0: 23 - t });
const REPARTO = x => A(1.4, { tipo: 'moto', nombre: 'A (tú), reparto', v0: 0, vel: { llega: 25, linea: 25, cruza: 25, sale: 28 }, ...x });
const rezagado = { id: 'P', nombre: 'Señor con bastón', tipo: 'peaton', modelo: 'baston', color: MORADO, mira: false, cruzaEnRojo: true, dLin: 0.6, vel: { anda: 2.6 }, ruta: { cruza: SUR, lado: 'izq', llega: 'fuera', sigue: 'fuera', antes: 10, despues: 14 } };
const G13 = { id: 'B', nombre: 'Tu amigo', tipo: 'turismo', color: VERDE, dLin: 24, vel: v(28), ruta: { entra: SUR, cEnt: 0 } }, C13 = { id: 'C', nombre: 'C', tipo: 'turismo', color: ROJO, dLin: 24, vel: v(26), ruta: { entra: 0, cEnt: 0 } };
// ---------- PC-14: el autobús con la rampa fuera ----------
const BUS14 = (quita, plan) => ({ id: 'A', nombre: 'A (tú), autobús', tipo: 'bus', color: ROJO, u: 4, carril: 'bus', v: 0, vel: 25, rampa: { x: 0, saca: [-2, -1], quita }, plan });
const clavado = (t, suceso) => ({ haz: 'para', ya: true, hasta: { t }, suceso });
const quieto = (u, der) => [[u, der], [u, der + 0.01]];
const E14 = { id: 'E', nombre: 'Viajera', tipo: 'peaton', modelo: 'adulto2', color: MORADO, camino: quieto(6.6, 9), vel: 1 }, F14 = { id: 'F', nombre: 'Viajero', tipo: 'peaton', modelo: 'adulto5', color: NARANJA };
// ---------- PC-15: la plataforma elevadora baja sobre la acera ----------
const FURGO15 = elevadora => ({ id: 'A', nombre: 'A (tú), furgoneta', tipo: 'furgo', color: BLANCO, ruta: { fijo: { brazo: 0, a: 4.6, b: -26, sentido: 'llega' } }, elevadora });
const pasea = x => ({ id: 'P', nombre: 'Peatona', tipo: 'peaton', modelo: 'mayora', color: MORADO, mira: false, dLin: 31.6, vel: { anda: 3.8 }, ruta: { camina: SUR, pts: [[13, 8.8], [21, 8.8], [23.4, 11.6], [29, 11.6], [31, 8.8], [42, 8.8]] }, ...x });

export const GRUPOS_N_PEATONES = [{ id: 'n_peatones', nombre: 'Peatones: segunda mirada' }];
export const ESCENAS_N_PEATONES = [
  { id: 'PC-01', doc: 'PT-01', ...g, corto: 'Pies bajo la furgoneta', titulo: 'Unos pies se mueven por debajo de una furgoneta aparcada', dur: 30,
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: CEDA, pasos: [SUR] }, marcas: PLAZAS, senales: [...S13, A30(40)],
    norma: 'RGC arts. 46.1.a, 46.1.b y 65.1.a', fuente: 'Norma; Prudencia',
    mirada: { t: 3.4, pista: 'unos pies por debajo de la furgoneta', donde: 'P', conflicto: 'Va hacia el paso y la furgoneta la tapa: saldrá justo cuando llegues.', falsas: ['los coches aparcados enfrente', 'la señal de 30'], otros: ['La furgoneta arranca marcha atrás y se mete en tu carril de repente', 'Alguien abre la puerta de la furgoneta cuando pasas a su lado'] },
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
    norma: 'RGC arts. 50.1.a, 46.1.a y 121.1; Ley de Tráfico, anexo I, punto 83; señal S-47', fuente: 'Norma',
    mirada: { t: 2.2, pista: 'una familia que va a cruzar', donde: 'M', conflicto: 'Cruzarán por aquí mismo: en esta calle no hace falta paso pintado.', falsas: ['que falte el paso de cebra', 'los árboles de la acera'], otros: ['Seguirán por la acera hasta el próximo paso de peatones pintado', 'Se apartarán al oírte llegar, porque en esta calle mandan los coches'] },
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
    mirada: { t: 4.4, pista: 'alguien llega por la otra acera', donde: { x: 2.4, y: -24.9 }, conflicto: 'Va a cruzar desde la izquierda mientras miras a quien te hace el gesto.', falsas: ['la mano del peatón', 'la señal del paso'], otros: ['El peatón que te hace el gesto cambia de idea y sale corriendo', 'El coche de detrás no espera y te adelanta por encima del paso'] },
    variantes: [
      { n: 'Bien: mira las dos aceras', ok: true,
        actores: [A(48, { vel: v(28), ignoraPie: ['P'], ordenes: [{ en: -26, v: 16 }, { en: 1, v: 26 }] }), cede(2.8, 7.4, 17), otro(7)],
        textos: { inicio: 'Paso de peatones sin semáforo. A la derecha, un peatón espera para cruzar.', 'P:gesto': 'Le hace un gesto con la mano: «pasa tú». A no acelera: mira también la otra acera.', 'Q:entra': 'Por la izquierda cruza otra persona. El gesto no hablaba por ella.', 'A:para': 'A se detiene y la deja pasar.', 'A:entra': 'El paso está vacío y el primero sigue cediendo: ahora sí pasa.', fin: 'Un gesto solo dice lo que hará quien lo hace. El paso se mira entero, de acera a acera.' } },
      { n: 'Mal: el gesto le vale por todo el paso', ok: false, espera: 'A:frenazo',
        actores: [A(48, { vel: v(28), ignoraPie: ['P'], cedePie: false, veA: 8.2, reac: 0.3, ordenes: [{ en: -26, v: 24 }, { en: 1, v: 26 }] }), cede(2.8, 7.4, 17), otro(3.6)],
        textos: { inicio: 'Paso de peatones sin semáforo. A la derecha, un peatón espera para cruzar.', 'P:gesto': 'Le hace un gesto con la mano: «pasa tú». A le da las gracias y sigue, mirándolo a él.', 'A:frenazo': 'Por la izquierda ya cruzaba otra persona. A frena a fondo.', fin: 'Quien cede con la mano cede lo suyo. No sabe quién viene detrás, ni manda en el paso.' } },
    ] },
  { id: 'PC-04', doc: 'OB-08', ...g, corto: 'Mantenimiento en la calle', titulo: 'Furgoneta de mantenimiento en tu carril: metro y medio y a 10', dur: 34, mide88: true, cerca: 34,
    via: { clase: 'calle', carriles: 1, w: 3.5, vmax: 30, vista: 70, encuadre: 18, senales: [{ tipo: 'R-301', texto: '30', u: -46, s: 1 }] },
    vial: [{ que: 'senal', u: -24, s: 1, tipos: ['P-18'], obra: true }, { que: 'conos', pts: [[-1.2, 3.3], [0.6, 2.4], [2.4, 1.75]], cada: 2 }, { que: 'conos', pts: [[9.6, 1.75], [13.2, 1.9], [14.6, 3.2]], cada: 2 }], gente: OBRERO,
    norma: 'RGC arts. 88.1 (en vigor desde el 1/10/2026) y 88.2', fuente: 'Norma',
    mirada: { t: 2, pista: 'la luz ámbar de la furgoneta parada', donde: 'K', conflicto: 'Ocupa parte de tu carril y hay alguien trabajando al lado.', falsas: ['la señal de 30', 'el carril contrario vacío'], otros: ['La furgoneta arranca de golpe y se mete en tu carril sin mirar', 'Alguien viene de frente por tu carril y no cabéis los dos'] },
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
  { id: 'PC-05', doc: 'PT-02', ...g, corto: 'La fila del colegio', titulo: 'Una fila del colegio cruza y se abre un hueco', dur: 34,
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA }, senales: [A30(44)],
    norma: 'RGC arts. 65.1.e y 46.1.a', fuente: 'Norma',
    mirada: { t: 7.6, pista: 'más niños detrás del hueco', donde: 'N4', conflicto: 'Son de la misma fila y ya bajan de la acera.', falsas: ['los niños que ya han cruzado', 'la señal de 30'], otros: ['El de detrás se cansa y te adelanta', 'La fila se da la vuelta en el paso'] },
    variantes: [
      { n: 'Bien: espera a la fila entera', ok: true,
        actores: [A(56, { vel: v(26), ordenes: [{ en: -40, v: 14 }, { en: 2, v: 26 }], paraEn: [{ dLin: 26.4, hasta: 19.3 }] }), ...COLEGIO(2.4)],
        textos: { inicio: 'Una fila del colegio va a cruzar la calle. No hay paso pintado.', 'M:entra': 'Baja la monitora con los primeros. A les deja sitio.', 'N3:sale': 'Queda un hueco, pero la fila no ha terminado: falta el otro monitor.', 'W:sale': 'Ahora sí: ha pasado el último.', fin: 'Una fila escolar tiene prioridad entera, del primero al último. El hueco del medio no es tuyo.' } },
      { n: 'Mal: se cuela por el hueco', ok: false, espera: 'N4:seClava',
        actores: [A(56, { vel: v(26), ignoraPie: ['M', 'N1', 'N2', 'N3', 'N4', 'N5', 'W'], ordenes: [{ en: -40, v: 14 }, { en: 2, v: 26 }], paraEn: [{ dLin: 26.4, hasta: 8.4 }] }), ...COLEGIO(2.4, true)],
        textos: { inicio: 'Una fila del colegio va a cruzar la calle. No hay paso pintado.', 'M:entra': 'Baja la monitora con los primeros. A les deja sitio.', 'N4:seClava': 'Ve un hueco y arranca. El siguiente niño ya bajaba y se para en seco en el bordillo.', fin: 'Un hueco en la fila no es el final. Mira si detrás vienen más niños y otro adulto.' } },
    ] },
  { id: 'PC-06', doc: 'PT-04', ...g, corto: 'Rampa hacia la isleta', titulo: 'El autobús saca la rampa y baja una silla de ruedas', dur: 34,
    via: { clase: 'calle', carriles: 2, w: 4.4, vmax: 30, vista: 60, encuadre: 18 }, pintadas: [ISLA6],
    norma: 'RGC arts. 65.1.d, 121.1 y 46.1.a', fuente: 'Norma; Prudencia',
    mirada: { t: 3.2, pista: 'la rampa que sale del autobús', donde: 'S', conflicto: 'Para bajar tiene que girar, y la isleta es estrecha: asomará a tu carril.', falsas: ['la luz del autobús', 'el carril contrario'], otros: ['El autobús arranca de golpe: se te meterá delante sin avisar', 'Los viajeros cruzan corriendo la calle por delante del autobús'] },
    variantes: [
      { n: 'Bien: deja sitio para el giro', ok: true, cola: 4,
        actores: [enVia(-44, 24, { carril: 1, orilla: 0.45, plan: [{ cuando: { t: 2 }, haz: 'vel', v: 16, suceso: 'afloja' }, { haz: 'para', u: -8, hasta: { t: 14.5 } }, { haz: 'vel', v: 12, suceso: 'sigue' }] }), BUS6, SILLA()],
        textos: { inicio: 'Un autobús está parado junto a una isleta. A va por el carril del otro lado.', 'A:afloja': 'Sale la rampa. A levanta el pie.', 'A:para': 'Se queda antes de la isleta: la silla necesita sitio para girar.', 'A:sigue': 'Ha terminado el giro y se aleja. A pasa despacio.', fin: 'Quien baja en silla no puede apartarse a un lado. Deja libre todo el hueco del giro.' } },
      { n: 'Mal: pasa rozando la isleta', ok: false, espera: 'A:roza', cola: 3,
        actores: [enVia(-44, 21, { carril: 1, orilla: -0.35, atento: false, plan: [marca({ u: -28 }, 'cabe'), marca({ u: -1 }, 'roza')] }), BUS6, SILLA({ vel: 2.6 })],
        textos: { inicio: 'Un autobús está parado junto a una isleta. A va por el carril del otro lado.', 'A:cabe': 'A ve salir la rampa y piensa que cabe.', 'A:roza': 'Pasa pegado al borde justo cuando la silla gira. Se queda a dos palmos.', fin: 'Tu carril estaba libre; el sitio para bajar, no. La isleta se queda corta para girar una silla.' } },
    ] },
  { id: 'PC-07', doc: 'PT-05', ...g, corto: 'El carro no cabe', titulo: 'La persona ya está en la isleta; su carro, todavía no', dur: 34,
    cruce: { forma: 'cruz', carriles: 1, w: 4.6, senal: CEDA, pasos: [SUR] }, pintadas: REFUGIO, senales: [...S13, A30(36)],
    norma: 'RGC arts. 65.1.a y 46.1.a', fuente: 'Norma',
    mirada: { t: 7.2, pista: 'el carro que queda detrás', donde: 'P', conflicto: 'Ocupa un trozo de tu carril aunque la persona ya esté en la isleta.', falsas: ['la isleta del centro', 'la señal del paso'], otros: ['El carro se suelta y rueda calle abajo hasta el coche de atrás', 'La persona se da la vuelta y cruza otra vez por delante de ti'] },
    variantes: [
      { n: 'Bien: espera también al carro', ok: true,
        actores: [A(46, { vel: v(26), ordenes: [{ en: -28, v: 15 }, { en: 2, v: 26 }], paraEn: [{ dLin: 0.2, hasta: 12 }] }), conCarro([9.6, 1], [{ t: 7.4, suceso: 'isleta' }, { t: 9.9, suceso: 'mete' }])],
        textos: { inicio: 'Una persona cruza con un carro de la compra. En medio de la calle hay una isleta.', 'A:cedePeaton': 'A la deja pasar.', 'P:isleta': 'Ella ya está en la isleta, pero el carro sigue en el carril. A no se mueve.', 'P:mete': 'Lo sube. Ahora está todo dentro.', 'A:entra': 'A pasa despacio.', fin: 'Cuenta todo lo que lleva: el carro, el perro o la bici. También tus retrovisores ocupan sitio.' } },
      { n: 'Mal: arranca al verla en la isleta', ok: false, espera: 'P:tiron',
        actores: [A(46, { vel: v(26), ignoraPie: ['P'], ordenes: [{ en: -28, v: 15 }, { en: 2, v: 26 }], paraEn: [{ dLin: 0.2, hasta: 7.9 }] }), conCarro([9, 0.35], [{ t: 7.4, suceso: 'isleta' }, { t: 9, suceso: 'tiron' }])],
        textos: { inicio: 'Una persona cruza con un carro de la compra. En medio de la calle hay una isleta.', 'P:isleta': 'Ella llega a la isleta. A le mira los pies y arranca.', 'P:tiron': 'El carro seguía en el carril. Tiene que dar un tirón para quitarlo.', fin: 'Los pies estaban a salvo y el carro no. Espera a que todo esté dentro de la isleta.' } },
    ] },
  { id: 'PC-08', doc: 'PT-09', ...g, corto: 'Día de mercado', titulo: 'Mercado: cruza un perchero lleno de ropa', dur: 40, limite: 20,
    cruce: { forma: 'cruz', carriles: 1, w: 3, plataforma: true }, senales: [{ tipo: 'S-47', q: SUR, d: 46 }], mercado: { a0: 14, a1: 46, b: 4.7, hueco: [22.6, 26.4] },
    norma: 'RGC arts. 46.1.a, 45 y 121.1; señal S-47', fuente: 'Norma; Prudencia',
    mirada: { t: 7.6, pista: 'alguien detrás de la ropa', donde: { x: 2.4, y: -24.9 }, conflicto: 'El perchero la tapa: saldrá en cuanto pase la última rueda.', falsas: ['los toldos', 'la señal de la entrada'], otros: ['El perchero se vuelca y la ropa cae encima de la furgoneta', 'Un coche aparcado sale justo cuando pasa la última rueda'] },
    variantes: [
      { n: 'Bien: espera a ver el hueco', ok: true,
        actores: [FURGO8({ ignoraPie: ['V'], paraEn: [{ dLin: 26, hasta: 14.6 }] }), vende(1.6), clienta(6.3)],
        textos: { inicio: 'Calle de mercado, con puestos a los dos lados. A pasa con la furgoneta, casi parada.', 'V:entra': 'Un vendedor cruza con un perchero. La ropa tapa el pasillo.', 'V:sale': 'Ha pasado el perchero, pero A todavía mira qué había detrás.', 'Q:sale': 'Había una clienta. Ya no queda nadie: A sigue despacio.', fin: 'Primero recuperas la vista del pasillo y después avanzas.' } },
      { n: 'Mal: arranca tras la última rueda', ok: false, espera: 'A:clava',
        actores: [FURGO8({ ignoraPie: ['V', 'Q'], paraEn: [{ dLin: 26, hasta: 7.8 }, { dLin: 24.6, desde: 9.1, hasta: 14.8 }], avisos: [{ t: 9.2, suceso: 'clava' }] }), vende(1.6), clienta(6.3)],
        textos: { inicio: 'Calle de mercado, con puestos a los dos lados. A pasa con la furgoneta, casi parada.', 'V:entra': 'Un vendedor cruza con un perchero. La ropa tapa el pasillo.', 'A:clava': 'Pasa la última rueda y A arranca. Detrás de la ropa venía una clienta y A clava los frenos.', fin: 'El perchero no era el peligro: era lo que lo tapaba.' } },
      { n: 'Otra ocasión: detrás no hay nadie', ok: true,
        actores: [FURGO8({ ignoraPie: ['V'], paraEn: [{ dLin: 26, hasta: 11.4 }] }), vende(1.6)],
        textos: { inicio: 'El mismo mercado y el mismo perchero.', 'V:entra': 'A espera a que cruce.', 'V:sale': 'Mira detrás de la ropa: el pasillo está vacío. Avanza despacio, sin quedarse parado por si acaso.', fin: 'Mirar no es esperar siempre. Si ves el hueco y está libre, se sigue.' } },
    ] },
  { id: 'PC-09', doc: 'OB-03', ...g, corto: 'Acera cortada', titulo: 'A la salida de la curva, una obra echa a la gente a la calzada', dur: 36,
    via: { clase: 'calle', carriles: 1, w: 3.5, vmax: 30, vista: 95, encuadre: 20, curva: { u0: -46, u1: -10, radio: 34, lado: 'der' }, senales: [{ tipo: 'R-301', texto: '30', u: -62, s: 1 }] },
    vial: [{ que: 'senal', u: -14, s: 1, tipos: ['P-18'], obra: true }], zanja: { u0: -8, u1: 38, d0: 4.05, d1: 6.6 },
    norma: 'RGC arts. 152.2, 85.4 y 46.1.a', fuente: 'Norma',
    mirada: { t: 5.4, pista: 'gente andando por la calzada', donde: 'P', conflicto: 'La valla ocupa la acera y no tiene otro sitio por donde pasar.', falsas: ['la valla de la obra', 'el coche de frente'], otros: ['La valla se cae a la calzada justo cuando pasas a su lado', 'Se pararán a esperarte dentro de la obra, detrás de la valla'] },
    variantes: [
      { n: 'Bien: espera y se separa', ok: true, cola: 5,
        actores: [enVia(-56, 24, { plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 17, suceso: 'afloja' }, { haz: 'adelanta', a: 'P', lateral: 1.6, vel: 14, avisa: 1.4, vuelve: 5, despues: 26 }] }), P09, deFrente(84, 22)],
        textos: { inicio: 'Curva a la derecha, y a la salida hay obras en la acera.', 'A:afloja': 'A ve la señal y entra despacio, porque no ve lo que hay detrás.', 'A:esperaFrente': 'Una peatona va por la calzada y de frente viene B. A espera detrás.', 'A:saleAdelantar': 'Ha pasado B. Ahora se abre y deja metro y medio.', 'A:adelantado': 'Vuelve a su sitio.', fin: 'Si la obra corta la acera, la calzada es de los dos. O dejas metro y medio, o esperas.' } },
      { n: 'Mal: se arrima a la valla', ok: false, espera: 'A:pasaCerca', cola: 4,
        actores: [enVia(-56, 24, { atento: false, plan: [marca({ t: 1.4 }, 'nada'), { cuando: { u: -16 }, haz: 'adelanta', a: 'P', lateral: 0.45, vel: 22, mira: false, desiste: false, avisa: 0.2, dur: 2, vuelve: 5 }] }), P09, deFrente(84, 22)],
        textos: { inicio: 'Curva a la derecha, y a la salida hay obras en la acera.', 'A:nada': 'A entra en la curva sin aflojar.', 'A:pasaCerca': 'Pasa a medio metro de una peatona que no puede apartarse: a un lado, el coche; al otro, la valla.', fin: 'Quien va a pie no tenía otro sitio. Cuando no cabéis todos, se espera.' } },
    ] },
  { id: 'PC-10', doc: 'OB-04', ...g, corto: 'Camión de la basura', titulo: 'El camión de la basura: sube un operario y falta otro', dur: 36, cerca: 34,
    via: { clase: 'calle', carriles: 1, w: 3.5, vmax: 30, vista: 65, encuadre: 18 }, contenedores: [[5.6, 4.9], [3.9, 4.9], [6.2, -4.9], [7.9, -4.9]],
    norma: 'RGC arts. 46.1.a, 84.1 y 85.1', fuente: 'Norma; Prudencia',
    mirada: { t: 3.6, pista: 'un estribo del camión vacío', donde: 'K', conflicto: 'Trabajan dos y solo se ve a uno. El otro cruzará por detrás del camión.', falsas: ['los contenedores de la acera', 'las luces de emergencia'], otros: ['El camión da marcha atrás hacia ti. Los operarios no lo han visto.', 'Se cae un contenedor del camión y rueda hasta tu carril.'] },
    variantes: [
      { n: 'Bien: busca al segundo', ok: true, cola: 5,
        actores: [enVia(-44, 26, { plan: [{ cuando: { t: 1.8 }, haz: 'vel', v: 14, suceso: 'afloja' }, { haz: 'para', u: -3 }, { haz: 'para', ya: true, hasta: { t: 12 } }] }), BASURA(), OP1, OP2],
        textos: { inicio: 'El camión de la basura está parado. Hay contenedores en las dos aceras.', 'A:afloja': 'Un operario sube al estribo. Pero el camión lleva dos estribos.', 'X:cruza': 'Ahí está el segundo: viene de la acera de enfrente y cruza por detrás del camión.', 'X:llega': 'Ya van los dos subidos. A espera a que arranque el camión.', fin: 'Cuenta los estribos, no los operarios que ves. Y si el camión te tapa la calle, espera.' } },
      { n: 'Mal: adelanta al ver subir a uno', ok: false, espera: 'A:frenazo', cola: 4,
        actores: [enVia(-44, 26, { tFrente: 0, tPeligro: 0, plan: [marca({ t: 1.8 }, 'ya'), { cuando: { t: 2.8 }, haz: 'carril', der: -1.5, avisa: 0.8, cede: false, dur: 2.4, suceso: 'adelanta2' }] }), BASURA(), OP1, OP2],
        textos: { inicio: 'El camión de la basura está parado. Hay contenedores en las dos aceras.', 'A:ya': 'Un operario sube al estribo. A cree que ya se van.', 'A:adelanta2': 'Sale a adelantar.', 'A:frenazo': 'El otro operario cruzaba desde la acera de enfrente. Frena a fondo.', fin: 'Que suba uno no quiere decir que hayan acabado. Mira a los dos lados antes de pasar.' } },
    ] },
  { id: 'PC-11', doc: 'AG-06', ...g, corto: 'Falta una tapa', titulo: 'Después de la tormenta falta la tapa de una alcantarilla', dur: 32, lado: 'F',
    via: { clase: 'calle', carriles: 1, w: 3.5, vmax: 30, vista: 60, encuadre: 16, firme: 'mojado' }, tapa: { u: 6, der: 2.55 },
    norma: 'RGC arts. 45, 46.1.h y 5.3', fuente: 'Norma; Prudencia',
    mirada: { t: 2.6, pista: 'un remolino junto a la rejilla', donde: { u: 6, der: 2.55 }, conflicto: 'El agua gira porque se cuela por un hueco sin tapa.', falsas: ['el agua de la acera', 'el coche de frente'], otros: ['El charco es hondo y el motor se para nada más entrar en él', 'El de delante frena de golpe para no mojar a los peatones'] },
    variantes: [
      { n: 'Bien: se queda antes y avisa', ok: true, cola: 6,
        actores: [enVia(-44, 24, { plan: [{ cuando: { t: 2 }, haz: 'vel', v: 12, suceso: 'afloja' }, { haz: 'para', u: 1.2, hasta: { t: 13 } }, { haz: 'luces', que: 'emerg', suceso: 'avisa' }, { haz: 'para', ya: true }] }), deFrente(58)],
        textos: { inicio: 'Ha dejado de llover fuerte y la calle vuelve a verse. Queda agua en la derecha.', 'A:afloja': 'A ve que el agua gira junto a la rejilla. Ahí falta algo.', 'A:para': 'Se detiene antes. No se va al otro carril: viene B.', 'A:avisa': 'Pone las luces de emergencia. Desde la acera avisará al 112.', fin: 'Un remolino en la calle es un sumidero abierto. No pases por encima ni des un volantazo.' } },
      { n: 'Mal: pasa por encima', ok: false, espera: 'A:cae', cola: 6,
        actores: [enVia(-44, 24, { atento: false, hunde: 'A:cae', plan: [marca({ t: 2 }, 'nada'), { cuando: { u: -0.4 }, haz: 'frena', dec: 4.4, hasta: 0, suceso: 'cae' }, { haz: 'para', ya: true }] }), deFrente(58)],
        textos: { inicio: 'Ha dejado de llover fuerte y la calle vuelve a verse. Queda agua en la derecha.', 'A:nada': '«Es un charco». A sigue igual.', 'A:cae': 'Ve el hueco cuando ya lo tiene encima. La rueda cae dentro y el coche se queda clavado.', fin: 'Con agua no se ve lo que hay debajo. El remolino lo estaba diciendo.' } },
    ] },
  { id: 'PC-12', doc: 'HU-02', ...g, corto: 'La aplicación del reparto', titulo: 'Semáforo en rojo y el móvil ofrece otro pedido', dur: 28,
    cruce: { forma: 'cruz', carriles: 1, pasos: [SUR], semaforo: VERDE_EN(7) },
    norma: 'RGC arts. 18.1 y 18.2', fuente: 'Norma',
    mirada: { t: 6.8, pista: 'un señor todavía en el paso', donde: 'P', conflicto: 'Anda despacio y sigue cruzando cuando se pone verde.', falsas: ['la oferta del móvil', 'el semáforo de los coches'], otros: ['Se da la vuelta y sale corriendo hacia la acera de antes', 'El coche de al lado arranca y se mete en tu carril'] },
    variantes: [
      { n: 'Bien: deja que caduque', ok: true,
        actores: [REPARTO({ hastaAcera: false, movil: { t0: 1.8, t1: 5.8 }, avisos: [{ t: 1.8, suceso: 'oferta' }, { t: 5.8, suceso: 'caduca' }] }), rezagado],
        textos: { inicio: 'A reparte en moto y espera en rojo. Un señor cruza despacio.', 'A:oferta': 'Salta un pedido con cuenta atrás. A no lo toca: parado en rojo, sigue conduciendo.', 'A:caduca': 'La oferta caduca. A sigue mirando la calle.', 'A:entra': 'Ya estaba verde, pero esperaba a que el señor pasara. Ahora sale.', fin: 'Los pedidos se miran con la moto aparcada, no en un semáforo.' } },
      { n: 'Mal: acepta con el móvil en la mano', ok: false, espera: 'A:clava',
        actores: [REPARTO({ ignoraPie: ['P'], movil: { t0: 1.8, t1: 8.2, mano: true }, avisos: [{ t: 1.8, suceso: 'oferta' }, { t: 9.4, suceso: 'clava' }], paraEn: [{ dLin: 1.4, hasta: 7.9 }, { dLin: 0, desde: 9.4, hasta: 14 }] }), rezagado],
        textos: { inicio: 'A reparte en moto y espera en rojo. Un señor cruza despacio.', 'A:oferta': 'Salta un pedido con cuenta atrás. A saca el móvil para aceptarlo.', 'sem:verde3': 'Se pone verde. A sigue mirando la pantalla.', 'A:clava': 'Levanta la vista, ve el verde y sale. El señor aún estaba en el paso.', fin: 'La prisa era de la aplicación, no tuya. El verde no quita a quien todavía cruza.' } },
    ] },
  { id: 'PC-13', doc: 'HU-10', ...g, corto: 'El convoy de amigos', titulo: 'Sigues a un amigo y el semáforo cambia entre los dos', dur: 28,
    cruce: { forma: 'cruz', carriles: 1, semaforo: AMBAR_EN(3.4) },
    norma: 'RGC arts. 143 y 53.1; anexo I, apartado 4 (semáforos: luz amarilla fija)', fuente: 'Norma',
    mirada: { t: 4.6, pista: 'el semáforo se pone amarillo', donde: { x: 5, y: -6 }, conflicto: 'Tu amigo pasa, pero tú tienes sitio de sobra para detenerte.', falsas: ['el coche de tu amigo', 'el coche de la otra calle'], otros: ['Tu amigo frena de golpe y tú le das por detrás en el paso', 'Un coche sale en verde por la derecha y choca contigo'] },
    variantes: [
      { n: 'Bien: se queda y sigue por su cuenta', ok: true,
        actores: [A(74, { vel: v(30) }), G13, C13],
        textos: { inicio: 'A sigue al coche de un amigo. No sabe bien la dirección.', 'sem:ambar3': 'Amarillo. El amigo pasa. A puede parar sin apuros.', 'C:entra': 'Se detiene sin prisa y pasan los de la otra calle. Al amigo ya lo verá.', fin: 'Antes de salir se comparte el destino y un sitio donde esperarse. Así nadie tiene que correr.' } },
      { n: 'Mal: pasa para no perderlo', ok: false, espera: 'A:pasaRojo',
        actores: [A(74, { vel: v(30), saltaRojo: true, pasaAmbar: true, atento: false }), G13, C13],
        textos: { inicio: 'A sigue al coche de un amigo. No sabe bien la dirección.', 'sem:ambar3': 'Amarillo. A tiene sitio para parar, pero no quiere perder a su amigo.', 'A:pasaRojo': 'Entra ya en rojo. C tiene verde y no puede salir: A le cruza por delante.', fin: 'Perder de vista a un amigo se arregla con una llamada, parado. Un cruce en rojo, no.' } },
    ] },
  { id: 'PC-14', doc: 'PR-07', ...g, corto: 'La rampa sigue fuera', titulo: 'Llevas el autobús: la silla ha subido y la rampa sigue fuera', dur: 34, lado: 'D',
    via: { clase: 'calle', carriles: 1, w: 3.5, vmax: 30, vista: 60, encuadre: 14, bus: { u0: -8, u1: 16, cuna: 9 } },
    norma: 'RGC arts. 11.1 y 72.1. El orden de la rampa es del procedimiento de cada autobús', fuente: 'Norma; Prudencia',
    mirada: { t: 1.6, pista: 'la rampa, todavía en la acera', donde: 'A', conflicto: 'El aviso de puertas no dice nada de la rampa.', falsas: ['el aviso de cierre de puertas', 'los que esperan en la parada'], otros: ['Un viajero que corre se ha quedado fuera', 'Un coche aparca delante y no te deja salir'] },
    variantes: [
      { n: 'Bien: silla, rampa y zona', ok: true,
        actores: [BUS14([7.6, 9.4], [clavado(2), clavado(7.4, 'silla'), clavado(11, 'recoge'), { haz: 'luces', que: 'izq', suceso: 'mira' }, clavado(13.5), { haz: 'carril', a: 1, avisa: 0, dur: 5, suceso: 'sale2' }]), E14, { ...F14, camino: quieto(8.4, 9.4), vel: 1 }],
        textos: { inicio: 'Llevas un autobús. Acaba de subir una persona en silla de ruedas.', 'A:silla': 'Antes de nada, que esté colocada y sujeta en su sitio.', 'A:recoge': 'Ahora se recoge la rampa, mirando que no haya nadie encima.', 'A:mira': 'Rampa dentro y puertas cerradas. Intermitente y espejos.', 'A:sale2': 'Todo listo: sale despacio.', fin: 'Son tres cosas: la silla en su sitio, la rampa dentro y la zona libre. Después se arranca.' } },
      { n: 'Mal: se fía del aviso de puertas', ok: false, espera: 'A:engancha',
        actores: [BUS14([60, 62], [clavado(2), clavado(4, 'pitido'), { haz: 'vel', v: 5, suceso: 'arranca' }, { cuando: { u: 5.6 }, haz: 'para', ya: true, dec: 3, suceso: 'engancha' }]), E14, { ...F14, camino: [[8.4, 8.6], [9.8, 10.8]], vel: 6, cuando: { t: 6 } }],
        textos: { inicio: 'Llevas un autobús. Acaba de subir una persona en silla de ruedas.', 'A:pitido': 'Suena el aviso de cierre de puertas. «Ya está».', 'A:arranca': 'Arranca. La silla no está sujeta y la rampa sigue en la acera.', 'A:engancha': 'La rampa barre la parada y un viajero se aparta de un salto. Frena.', fin: 'El aviso solo habla de las puertas. La rampa y la silla se comprueban mirando.' } },
    ] },
  { id: 'PC-15', doc: 'PR-10', ...g, corto: 'Plataforma sobre la acera', titulo: 'Bajas la plataforma de carga y alguien viene por la acera', dur: 26, durMin: 24.5, urbana: true,
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: CEDA }, marcas: [{ tipo: 'bateria', brazo: SUR, cortes: [24.4, 27.6] }],
    norma: 'RGC arts. 5.3 y 121.1. El manejo de la plataforma es del manual del equipo', fuente: 'Norma; Prudencia',
    mirada: { t: 2.2, pista: 'alguien viene por la acera', donde: 'P', conflicto: 'La plataforma bajará justo por donde va a pasar.', falsas: ['la carga de la furgoneta', 'los coches de la calle'], otros: ['Un coche pasa muy cerca de la plataforma', 'La carga se cae al bajar por la plataforma'] },
    variantes: [
      { n: 'Bien: la deja arriba y espera', ok: true,
        actores: [FURGO15([[0, 1.3], [18, 1.3], [22, 0.17]]), pasea({ avisos: [{ t: 2, suceso: 'viene' }, { t: 7.5, suceso: 'pasa2' }, { t: 18, suceso: 'baja' }] })],
        textos: { inicio: 'Vas a descargar con la plataforma trasera. Cae justo sobre la acera.', 'P:viene': 'Llega una persona. La plataforma se queda arriba.', 'P:pasa2': 'La dejas pasar por un sitio libre, lejos del borde.', 'P:baja': 'Ya no hay nadie cerca y la zona está marcada: ahora se baja.', fin: 'La plataforma no se mueve mientras alguien pueda pasar al lado. Y mejor si no cae en la acera.' } },
      { n: 'Mal: la baja, «ya se apartará»', ok: false, espera: 'P:frena2',
        actores: [FURGO15([[0, 1.3], [4.4, 1.3], [8.4, 0.17]]), pasea({ paraEn: [{ dLin: 22.5, hasta: 13.5 }], ruta: { camina: SUR, pts: [[13, 8.8], [23.6, 8.8], [24, 11.6], [29, 11.6], [31, 8.8], [42, 8.8]] }, avisos: [{ t: 2, suceso: 'viene' }, { t: 4.4, suceso: 'baja' }, { t: 9.6, suceso: 'frena2' }] })],
        textos: { inicio: 'Vas a descargar con la plataforma trasera. Cae justo sobre la acera.', 'P:viene': 'Llega una persona. «Ya me verá».', 'P:baja': 'Empieza a bajar la plataforma sin nada que lo avise.', 'P:frena2': 'Se la encuentra delante, a la altura de las rodillas, y se queda parada.', fin: 'Quien va por la acera no tiene que esquivar tu descarga. Se para la operación, se marca la zona y se sigue.' } },
    ] },
];
