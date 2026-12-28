// escenas_n_dosruedas.js — «Bicis y motos: segunda mirada» (BM-01…). Casos nuevos del 28/12/2026. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Salen de una propuesta de 200 casos (doc: su código allí); las normas están cotejadas con el BOE. Brazos: 0 este, 1 norte, 2 oeste, 3 sur. mirada: ver escenas_n_peatones.js.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const ESTE = 0, NORTE = 1, SUR = 3, g = { grupo: 'n_dosruedas', yo: 'A' }, v = k => ({ llega: k, linea: k, cruza: k, sale: k });
const A = (dLin, x = {}, ruta = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, dLin, ruta: { entra: SUR, ...ruta }, ...x });
// ---------- BM-01: vía ciclista de dos sentidos en la acera de la derecha. Cada bici, por su derecha ----------
const porDetras = (dLin, x) => ({ id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, mira: false, dLin, vel: { anda: 15 }, ruta: { cruza: ESTE, lado: 'izq', a: 9.25, llega: 'frente', sigue: 'frente', antes: 60, despues: 60 }, ...x });
const deFrente = (dLin, x) => ({ id: 'D', nombre: 'Ciclista de frente', tipo: 'ciclista', color: NARANJA, mira: false, dLin, vel: { anda: 15 }, ruta: { cruza: ESTE, lado: 'der', a: 7.75, llega: 'frente', sigue: 'frente', antes: 60, despues: 60 }, ...x });

export const GRUPOS_N_DOSRUEDAS = [{ id: 'n_dosruedas', nombre: 'Bicis y motos: segunda mirada' }];
export const ESCENAS_N_DOSRUEDAS = [
  { id: 'BM-01', doc: 'CI-01', ...g, corto: 'Carril bici doble', titulo: 'Giras a la derecha y el carril bici tiene dos sentidos', dur: 30,
    cruce: { forma: 'cruz', carriles: 1, rc: 3, senal: ['ceda', '', 'ceda', ''], biciDoble: ESTE }, senales: [{ tipo: 'R-301', texto: '30', q: SUR, d: 34 }, { tipo: 'S-45', q: ESTE, d: -0.3 }, { tipo: 'S-45', q: ESTE, d: -4.5, sale: true }],
    pintadas: [{ que: 'seto', brazo: NORTE, pts: [[9.5, -5.4], [46, -5.4]], alto: 1.65, ancho: 1.1 }],
    norma: 'RGC arts. 64.2.a y b, y 74.1', fuente: 'Norma',
    mirada: { t: 5, pista: 'una bici detrás del seto', donde: 'D', conflicto: 'Viene de frente por el carril bici y cruzará cuando creas que ya puedes girar.', falsas: ['el ceda el paso de la otra calle', 'la señal de 30'] },
    variantes: [
      { n: 'Bien: mira los dos sentidos', ok: true,
        actores: [A(44, { ordenes: [{ en: -26, v: 18 }, { en: 6, v: 25 }], vel: { llega: 27, giro: 12, sale: 25 } }, { gira: 'der' }), porDetras(32), deFrente(42)],
        textos: { inicio: 'A va a girar a la derecha. Al lado hay un carril bici con dos sentidos.', 'A:cedePeaton': 'Por detrás llega una bici. A señaliza, afloja y la deja pasar.', 'C:entra': 'Ya pasa. Pero A no arranca detrás de ella: mira también hacia delante.', 'D:entra': 'Detrás del seto venía otra, en sentido contrario.', 'D:sale': 'Nadie por ningún lado: A termina el giro.', fin: 'Antes de cortar un carril bici se mira a los dos lados: por el espejo y por delante.' } },
      { n: 'Mal: gira al pasar la primera', ok: false, espera: 'D:frenazo',
        actores: [A(44, { ordenes: [{ en: -26, v: 18 }, { en: 6, v: 25 }], vel: { llega: 27, giro: 12, sale: 25 }, ignoraPie: ['D'] }, { gira: 'der' }), porDetras(32), deFrente(42)],
        textos: { inicio: 'A va a girar a la derecha. Al lado hay un carril bici con dos sentidos.', 'A:cedePeaton': 'Por detrás llega una bici. A la ve por el espejo y la deja pasar.', 'C:entra': '«Ya está», piensa A, y arranca mirando todavía al espejo.', 'D:frenazo': 'De frente venía otra bici. Tiene que frenar en seco para no darle.', fin: 'La segunda bici también tenía prioridad. Un seto junto al carril bici puede tapar a quien viene.' } },
    ] },
];
