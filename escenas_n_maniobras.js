// escenas_n_maniobras.js — «Maniobras y coches automáticos» (MA-01…). Casos nuevos del 28/12/2026. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Artículos leídos el 28/12/2026 en el Reglamento General de Circulación consolidado (BOE-A-2003-23514). Los textos son propios.
// La calle es la norte-sur de escenas_estacionar.js. barre: ['A'] (escena o versión) = en el suelo, lo que va barriendo el morro de ese vehículo: piezas_n_maniobras.js.
// mirada: datos del modo «primera mirada»: { t, pista, donde, conflicto, falsas }.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const ESTE = 0, NORTE = 1, SUR = 3;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const CALLE = { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: ['ceda', '', 'ceda', ''] };
const enBateria = (id, a, color = GRIS) => ({ id, nombre: 'Coche aparcado', tipo: 'turismo', color, ruta: { fijo: { brazo: ESTE, a: 5.3, b: -a, sentido: 'llega' } } });
export const GRUPOS_N_MANIOBRAS = [{ id: 'n_maniobras', nombre: 'Maniobras y coches automáticos' }];
const g = { grupo: 'n_maniobras', yo: 'A' };

const PLAZAS = [enBateria('K1', 27.6), enBateria('K2', 33.2, VERDE), enBateria('K3', 36, NARANJA), enBateria('K4', 24.8, BLANCO)];
const MOTO = { id: 'M', nombre: 'Moto', tipo: 'moto', color: ROJO, dLin: 52, ruta: { entra: NORTE, cEnt: 0, lat: [[60, -0.15], [-90, -0.15]] } };
const ENTRADA = [{ m: 15, v: 25 }, { m: 12.3, ab: 0.9, v: 15, int: 'der' }];

export const ESCENAS_N_MANIOBRAS = [
  { id: 'MA-01', doc: 'AP-08', ...g, corto: 'El morro también barre', titulo: 'Metes la trasera en la plaza y el morro sale al otro carril', cruce: CALLE, limite: 30, barre: ['A'], marcas: [{ tipo: 'bateria', brazo: SUR, cortes: [23.4, 26.2, 29, 31.8, 34.6, 37.4] }],
    norma: 'RGC arts. 81.1 y 81.3', fuente: 'Norma', mirada: { t: 7, pista: 'Una moto de frente, por el otro carril', donde: 'M', conflicto: 'El morro va a salir a su carril al girar', falsas: ['El coche verde de al lado', 'El bordillo del fondo de la plaza'] },
    variantes: [
      { n: 'Bien: para el giro y deja pasar a la moto', ok: true,
        actores: [A({ v0: 25, mira: false, atento: false, ruta: { libre: { brazo: SUR, a: 54, carril: 0, sentido: 'llega', quedaParado: true, pasos: [...ENTRADA, { m: 0.6, giro: 12, atras: true, v: 3, int: 'der', suceso: 'recula' }, { m: 0.75, giro: 18, atras: true, v: 3, int: 'der', pausa: 2.7, suceso: 'sigue' }, { m: 5.08, giro: 60, atras: true, v: 4, int: 'der' }, { m: 0.25, atras: true, v: 3 }] } } }), MOTO, ...PLAZAS],
        textos: { inicio: 'A va a meter el coche de culo en un hueco en batería.', 'A:recula': 'Marcha atrás, despacio. La trasera entra y el morro se va al otro lado.', 'M:fuera': 'Se acerca una moto. A para a medio giro: el morro iba a salir a su carril.', 'A:sigue': 'La moto ya ha pasado. A termina el giro.', fin: 'La cámara enseña la trasera; el morro barre por delante. Se mira a los dos sitios y se para en cuanto se acerca alguien.' } },
      { n: 'Mal: solo mira la cámara de atrás', ok: false, espera: 'M:frenazo',
        actores: [A({ v0: 25, mira: false, atento: false, ruta: { libre: { brazo: SUR, a: 54, carril: 0, sentido: 'llega', quedaParado: true, pasos: [...ENTRADA, { m: 0.6, giro: 12, atras: true, v: 3, int: 'der', suceso: 'recula' }, { m: 0.75, giro: 18, atras: true, v: 3, int: 'der', suceso: 'sigue' }, { m: 5.08, giro: 60, atras: true, v: 4, int: 'der' }, { m: 0.25, atras: true, v: 3 }] } } }), MOTO, ...PLAZAS],
        textos: { inicio: 'A va a meter el coche de culo en un hueco en batería.', 'A:recula': 'Marcha atrás, mirando solo la pantalla. Por detrás todo va bien.', 'M:frenazo': 'El morro ha salido al otro carril, justo por donde venía la moto. Tiene que frenar a fondo.', fin: 'Al girar marcha atrás, la esquina de delante se abre más que ninguna. Eso no sale en la cámara trasera.' } },
    ] },
];
