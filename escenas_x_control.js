// escenas_x_control.js — «Radares y controles de policía» (KM-01 a KM-06 y PO-01 a PO-17). Explican qué debe hacer quien conduce y qué puede hacer o no el agente según la ley.
// Lo que hacen las personas va en «actuan» (persona_guion.js y gestos_control.js); lo que se ve, en piezas_x_control.js. Entre «Bien» y «Mal» la calle, el control y los demás son los mismos.
// Cada artículo se ha leído en el BOE (LISTAS.md dice dónde). Textos propios. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, OSCURO = 0x22242a;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', modelo: 'peugeot_308', color: AZUL, faros: 'cruce', ...x });
const coche = (id, x) => ({ id, nombre: id, tipo: 'turismo', color: ROJO, faros: 'cruce', ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const luz = (que, cuando, suceso) => ({ cuando, haz: 'luces', que, suceso });
const tras = (q, mas, suceso) => marca({ tras: q, mas }, suceso);
const quieto = hasta => ({ haz: 'para', ya: true, hasta });
const g = { grupo: 'x_control', yo: 'A', lado: 'F' };

// ---- El control de siempre: avenida de dos carriles por sentido. Los conos cierran el derecho, que queda para los que paran; el tráfico sigue por el izquierdo ----
const CALLE = { clase: 'calle', carriles: 2, vmax: 50, vista: 92, encuadre: 34, aparca: { u0: -46, u1: 56 } };
const CONOS = [{ que: 'conos', pts: [[-74, 6.2], [-54, 3.25], [-31, 3.25]], cada: 3.6, luz: true }, { que: 'conos', pts: [[-7, 3.25], [22, 3.25]], cada: 3.6 }, { que: 'cartel', u: -84, s: 1, texto: ['CONTROL', 'DE POLICÍA'], fondo: 'azul' }];
const poli = (id, u, x) => ({ id, nombre: 'Policía', tipo: 'policia', color: BLANCO, carril: 'aparca', u, parado: true, ...x });
const PATRULLAS = [poli('G1', -37, { carril: 1, orilla: 0.1, giro: 9, modelo: 'tucson' }), poli('G2', -22, { modelo: 'corolla' }), poli('G3', 33, { modelo: 'qashqai' }), poli('G4', 45, { modelo: 'megane2' })];
const NOCHE = { ambiente: 'noche', foco: [{ u: -10, der: 9.6, mira: 1 }, { u: 22, der: 10.5, mira: -1 }] }, MESA = { u: 14.5, der: 10.1 };
// tráfico que pasa por el carril que queda
const PASAN = [coche('B', { carril: 2, u: -112, v: 27, vel: 27, orilla: -0.15, color: GRIS, modelo: 'megane2' }), coche('D', { sentido: -1, carril: 1, u: 70, v: 34, vel: 34, color: ROJO, modelo: 'ibiza_1996' })];
// cómo entra A en la zona de control y para donde le dicen
const ENTRA = (u = 8) => [marca({ t: 1.2 }, 've'), { haz: 'vel', v: 22 }, { cuando: { u: -29 }, haz: 'carril', a: 1, orilla: 0.55, dur: 3, avisa: 1, cede: false, suceso: 'entraControl' }, { haz: 'para', u, dec: 1.4 }];
const SALE = q => [luz('izq', q, 'sigue'), quieto({ tras: 'A:sigue', mas: 1.6 }), quieto({ libre: { carril: 2, det: 24, del: 8 } }), { haz: 'vel', v: 24 }, { cuando: { u: 27 }, haz: 'carril', a: 2, orilla: 0, dur: 3, avisa: 0, cede: false }];
const LLEGA = x => A({ carril: 2, u: -66, v: 28, vel: 28, ...x });
// ---- Las personas ----
const TU = x => ({ id: 'P', de: 'A', plaza: 'cond', modelo: 'adulto3', color: 0x2f4f8f, entorna: { cond: 0 }, ...x });
const agente = (id, en, x) => ({ id, agente: true, modelo: 'adulto1', en, hacia: 180, vel: 4.4, ...x });
// G hace la seña de entrar; H atiende en la ventanilla; M está en la mesa
const G = x => agente('G', [-30.5, 4.1], { planos: false, modelo: 'adulto3', guion: [{ haz: 'siga', lado: -1, t: 1.4, dur: 5.6 }, { haz: 'gira', hacia: 180 }], ...x });
const VEN = { de: 'A', p: [-0.12, -1.5] }, BOCA = { de: 'A', p: [0.32, -0.9] };      // junto a la ventanilla, un poco por detrás, y a la altura de la boca de quien conduce
const H = (guion, x) => agente('H', [9.4, 3.75], { guion: [{ haz: 'alto', t: 5.5, tras: 'A:entraControl', dur: 3.2, cam: false }, { haz: 'anda', tras: 'A:para', mas: 0.3, a: [VEN] }, { haz: 'gira', hacia: { de: 'A', p: [0.3, -0.5] } }, ...guion], planos: true, ...x });
const M = x => agente('M', [14.2, 10.9], { hacia: 90, modelo: 'adulto5', planos: false, guion: [], ...x });
const SOPLO = [2.0, 1.5, -1.95], SV = [0.2, 1.15, -0.95];      // de cerca, en la ventanilla
const ventana = { haz: 'ventana', tras: 'A:para', mas: 0.5, k: 1 };

const at = (t, suceso) => marca({ t }, suceso), PAT = q => PATRULLAS.map(p => (q && q[p.id] ? { ...p, parado: undefined, ...q[p.id] } : p));
// A ya está parado en la zona de control (para no repetir la entrada en todas)
const YA = (plan, x) => A({ carril: 1, orilla: 0.55, u: 8, v: 0, vel: 0, atento: false, faros: 'posicion', motorApagado: 'A:para', plan: [{ haz: 'para', ya: true, seg: 0.1 }, ...plan], ...x });
const YA_DIA = (plan, x) => YA(plan, { faros: 'no', ...x }), FUERA = { sinConductor: true };
const ESPERA = quieto({ t: 999 });
// De pie en la acera, junto a la mesa: quien conduce y el agente, de frente
const DE_PIE = { modelo: 'adulto3', color: 0x2f4f8f, en: [12.9, 9.15], hacia: 180 }, HP = [11.8, 9.15], BOCA2 = [12.62, 9.12];
const PLANO = { de: 'A', cam: [4.35, 1.7, 0.7], ve: [4.35, 1.42, 3.8] };
const VENT = { cam: SOPLO, ve: SV };
const VUELVE = (t, x) => [{ haz: 'anda', t, a: [[11.6, 8.6], [11.2, 5.2], [10.6, 3.95]], cam: [6.5, 2.4, -3.4], ve: [1, 0.9, 0], de: 'A' }, { haz: 'abre', puerta: 'cond', de: 'A' }, { haz: 'sube', puerta: 'cond', de: 'A', como: 'sube' }, { haz: 'cierra', puerta: 'cond', de: 'A' }];
const ficha = (desde, hasta, titulo, lineas, tono, x) => ({ en: [12.35, 8.7], alto: 1.86, desde, hasta, titulo, lineas, tono, ...x });

const VENP = { de: 'A', p: [-0.12, -1.3] };      // la cara del agente, vista desde dentro
const HV = (guion, x) => agente('H', VEN, { hacia: { de: 'A', p: [0.3, -0.5] }, guion, ...x });      // el agente, ya en la ventanilla
const HS = (guion, x) => agente('H', HP, { hacia: 0, planos: false, guion, ...x });      // el agente, de pie en la acera
const FV = { en: { de: 'A', p: [0, -0.2] }, alto: 1.6 };      // el cartel, encima del coche cuando se mira la ventanilla de cerca
const ESCALA = (tasa, titulo, lineas, tono, x) => ficha('A:cifra', null, titulo, lineas, tono, { escala: tasa, grande: 1.2, ...x });
const AUT = { clase: 'autovia', vista: 300, encuadre: 45 }, CONV = { clase: 'convencional', vmax: 90, vista: 170, encuadre: 38 };
const LEJOS = [coche('D', { sentido: -1, carril: 1, u: 190, v: 96, vel: 96, color: GRIS }), coche('E', { sentido: -1, carril: 2, u: 60, v: 98, vel: 98, color: NARANJA, modelo: 'ibiza_1996' })];
const CERCA2 = [coche('B', { u: -372, v: 94, vel: 94, color: ROJO, modelo: 'megane2' }), ...LEJOS];
const FRENTE = [coche('B', { sentido: -1, u: 60, v: 82, vel: 82, color: ROJO, modelo: 'megane2' }), coche('D', { sentido: -1, u: 180, v: 80, vel: 80, color: GRIS })];
// KM-05: el coche de policía mira a los de frente; C y E llegan de frente
const DEFRENTE = frena => [poli('G1', -76, { sentido: -1, carril: 'arcen', modelo: 'tucson', luces: false }), coche('C', { sentido: -1, u: 290, v: 80, vel: 80, color: VERDE, modelo: 'ibiza_1996', atento: false, plan: frena ? [{ cuando: { tras: 'A:avisa', mas: 1.3 }, haz: 'frena', dec: 6.4, hasta: 40, suceso: 'clava' }] : [] }), coche('E', { sentido: -1, u: 314, v: 80, vel: 80, color: NARANJA, reac: 0.8 }), coche('B', { u: -215, v: 78, vel: 78, color: ROJO, modelo: 'megane2' })];

const AL_FRENTE = (t, dur) => ({ haz: 'espera', junto: true, t, dur, cam: [-8.5, 3, -0.4], ve: [8, 0.9, 0] }), DETRAS_DE = (t, dur) => ({ haz: 'espera', junto: true, t, dur, cam: [10, 3.3, -4.2], ve: [-7, 0.7, 0.2] });      // la cámara, mirando hacia delante o hacia el que viene detrás
// El encuadre se queda puesto de a a b (los pasos de en medio no lo sueltan)
const BOCAP = { cam: [1.5, 1.6, -1.75], ve: [0.2, 1.12, -0.5] };      // muy de cerca, para la prueba de saliva
const queda = P => (a, b) => ({ haz: 'espera', junto: true, t: a, dur: b - a, ...P }), QV = queda(VENT), QP = queda(PLANO);
// PO-09: el perro da la vuelta al coche por la izquierda y se sienta detrás; en la mala lo distraen al llegar a la derecha
const FUERA_COCHE = { modelo: 'adulto3', color: 0x2f4f8f, en: [11.4, 9.2], hacia: { de: 'A', p: [-1, 0] } }, HF = guion => agente('H', [12.6, 9.6], { hacia: { de: 'A', p: [-1, 0] }, planos: false, guion });
const PCAMINO = [[10.9, 3.95], [6.0, 3.85], [4.9, 4.4]], RUTA_P = [[10.95, 7.2], [8, 7.1], [6, 7.1]];
const PERRO = mal => ({ guia: 'K', modelo: 'pastor', en: [12.2, 6.0], hacia: [11, 6.8], vel: 3, marca: mal ? undefined : 15, guion: mal ? [{ haz: 'anda', t: 3, a: RUTA_P }, { haz: 'gira', hacia: [6.3, 8.2] }] : [{ haz: 'anda', t: 3, a: [...RUTA_P, [5.0, 6.6], [4.85, 5.7]] }, { haz: 'gira', hacia: { de: 'A', p: [0, 0] } }] });
const GUIA = mal => agente('K', [13.2, 6.3], { hacia: 180, vel: 3, modelo: 'adulto5', lado: -1, guion: [{ haz: 'espera', junto: true, t: 2, dur: mal ? 18 : 20, cam: [-7.4, 2.5, -1.2], ve: [-1.2, 0.75, 1.0], de: 'A' }, { haz: 'anda', t: 3.4, a: [[11.6, 7.9], [8.6, 7.95], ...(mal ? [[7.4, 7.95]] : [[6, 7.8], [4.2, 7.0], [3.9, 6.3]])], cam: false }, ...(mal ? [] : [{ haz: 'gira', hacia: { de: 'A', p: [-1.5, 0] } }])] });
// PO-10
const DETRAS = { modelo: 'adulto3', color: 0x2f4f8f, en: [4.6, 7.2], hacia: [3.6, 7.4] }, PMAL = { cam: [-6.4, 2.0, -2.6], ve: [-2.1, 0.9, 0.5], de: 'A' };
const H2 = guion => agente('H', [12.4, 9.15], { hacia: 0, planos: false, guion });
const PASAJERO = guion => ({ id: 'Q', modelo: 'adulto1', color: 0x7a4b3a, en: [11.35, 9.2], hacia: 0, planos: false, guion });
// PO-13: el conductor de C, con las manos a la espalda, hasta el coche patrulla
const PARADO_DELANTE = coche('C', { carril: 'aparca', u: 15, parado: true, color: VERDE, modelo: 'ibiza_1996', faros: 'no', sinConductor: true });
const PG3 = { de: 'G3', cam: [-7.2, 2.3, 1.15], ve: [-0.4, 1.1, 1.35] };
const CONTRASTE = ['Prueba de contraste', ['Adelantas el importe', '+Si sale negativa, te lo devuelven', '!Si sale positiva, la pagas tú'], 'info'];
const DERECHOS = ['Quien es detenido puede', ['Callar', 'Tener abogado e intérprete', 'Avisar a alguien', 'Que lo vea un médico'], 'info'];
const DETENCION = ver => [{ id: 'D1', modelo: 'adulto1', color: 0x5a5f45, en: [15.6, 9.3], hacia: 0, planos: ver, lado: -1, guion: [{ haz: 'pose', que: 'espalda', dur: 21 }, { haz: 'anda', junto: true, t: 4, a: [[24, 9.4], [31.8, 9.2]], vel: 3.6 }, { haz: 'espera', junto: true, t: 18, dur: 8.6, ...PG3 }, { haz: 'abre', puerta: 'tder', de: 'G3', sola: true, t: 20.8, cam: false }, { haz: 'sube', puerta: 'tder', de: 'G3', cam: false }] }, agente('H', [14.5, 9.6], { hacia: 0, vel: 3.6, planos: false, guion: [{ haz: 'anda', t: 4.3, a: [[23, 9.8], [30.4, 9.75]] }, { haz: 'gira', hacia: { de: 'G3', p: [-0.6, 0.8] } }, { haz: 'cierra', puerta: 'tder', de: 'G3', t: 26.2 }] })];
// Camión: apartadero de una convencional
const APARTA = { clase: 'convencional', vmax: 90, vista: 120, encuadre: 34, linea: [[Infinity, 'continua']], senalAdelantar: false, sinBionda: true, apartadero: { u0: -30, u1: 60, cuna: 18, w: 4.4 } };
const CONOS_CAMPO = [{ que: 'conos', pts: [[-12, 4.1], [34, 4.1]], cada: 4.6 }, { que: 'cartel', u: -62, s: 1, texto: ['CONTROL', 'DE POLICÍA'], fondo: 'azul' }];
const PATRULLA_CAMPO = { id: 'G1', nombre: 'Policía', tipo: 'policia', color: BLANCO, modelo: 'tucson', carril: 1, orilla: 4.4, u: 26, parado: true };
const PASAN_CAMPO = [coche('B', { u: -140, v: 58, vel: 58, color: ROJO, modelo: 'megane2' }), coche('D', { sentido: -1, u: 130, v: 62, vel: 62, color: GRIS })];
const CAMION = plan => ({ id: 'A', nombre: 'A (tú, en camión)', tipo: 'rigido', color: 0x2f6fde, carril: 1, orilla: 4.5, u: 10, v: 0, vel: 0, atento: false, faros: 'no', motorApagado: 'A:para', sinConductor: true, plan: [{ haz: 'para', ya: true, seg: 0.1 }, ...plan] });
const CAMIONERO = guion => ({ id: 'P', modelo: 'adulto3', color: 0x2f4f8f, chaleco: true, en: { de: 'A', p: [-5.9, 1.5] }, hacia: { de: 'A', p: [-6.9, 1.5] }, guion }), INSPECTOR = guion => agente('H', { de: 'A', p: [-6.95, 1.5] }, { hacia: { de: 'A', p: [-5.9, 1.5] }, planos: false, guion });
const PAPEL = { de: 'A', p: [-6.4, 1.45] }, PAPEL2 = { de: 'A', p: [-6.5, 1.35] }, PCAM = { cam: [-8.2, 1.75, 4.0], ve: [-6.2, 1.25, 1.3], de: 'A' }, PCAJA = { cam: [-11.4, 2.7, 2.6], ve: [-5.0, 1.75, 0], de: 'A' }, QC = queda(PCAM), FCAM = { en: { de: 'A', p: [-6.4, 1.4] }, alto: 1.95 };
const ABRECAJA = [{ haz: 'anda', t: 9, a: [{ de: 'A', p: [-5.5, 0.4] }], ...PCAJA }, { haz: 'gira', hacia: { de: 'A', p: [-4, 0.4] } }, { haz: 'empuja', a: { de: 'A', p: [-4.6, 0.3] }, alto: 1.5, dur: 1.4, como: 'abre', ...PCAJA }, { haz: 'anda', a: [{ de: 'A', p: [-6.2, 1.2] }, { de: 'A', p: [-6.0, 2.3] }], ...PCAJA }, { haz: 'gira', hacia: { de: 'A', p: [-4.6, 0] } }, { haz: 'espera', junto: true, dur: 11, ...PCAJA }];
const MIRACAJA = [{ haz: 'anda', t: 14.6, a: [{ de: 'A', p: [-7.0, -0.7] }] }, { haz: 'gira', hacia: { de: 'A', p: [-4, -0.2] } }, { haz: 'ensena', que: 'linterna', a: { de: 'A', p: [-6.4, -0.5] }, alto: 1.35, dur: 5 }];
// PO-16: el control, al fondo de la recta
const VIENE = [coche('D', { u: -262, v: 78, vel: 78, color: GRIS }), coche('B', { sentido: -1, u: 150, v: 70, vel: 70, color: ROJO, modelo: 'megane2' })];
const CONTROL_LEJOS = sale => [{ id: 'G1', nombre: 'Policía', tipo: 'policia', color: BLANCO, modelo: 'tucson', carril: 1, orilla: 3.1, u: 74, parado: true }, sale ? { id: 'G2', nombre: 'Policía', tipo: 'policia', color: BLANCO, modelo: 'corolla', sentido: -1, carril: 1, orilla: 3.1, u: 66, v: 0, vel: 0, atento: false, plan: [quieto({ tras: 'A:vuelta', mas: 1.8 }), { haz: 'vel', v: 72, suceso: 'sale' }, { haz: 'carril', a: 1, orilla: 0, cede: false, avisa: 0, dur: 2.5 }] } : { id: 'G2', nombre: 'Policía', tipo: 'policia', color: BLANCO, modelo: 'corolla', sentido: -1, carril: 1, orilla: 3.1, u: 66, parado: true }];
// PO-17
const PMOTO = { cam: [3.0, 1.75, -2.7], ve: [0, 1.05, -0.3], de: 'A' }, QM = queda(PMOTO), MOTO = (plan, x) => ({ id: 'A', nombre: 'A (tú, en moto)', tipo: 'moto', color: 0x3b4350, carril: 1, orilla: 0.4, u: 8, v: 0, vel: 0, atento: false, faros: 'cruce', motorApagado: 'A:para', plan: [{ haz: 'para', ya: true, seg: 0.1 }, ...plan], ...x });
const MOTORISTA = guion => ({ id: 'P', de: 'A', plaza: 'moto', casco: 'moto', modelo: 'adulto3', color: 0x2f4f8f, guion }), HM = guion => agente('H', [8.35, 3.95], { hacia: [8, 5.2], planos: false, guion });

export const GRUPOS_X_CONTROL = [{ id: 'x_control', nombre: 'Radares y controles de policía' }];
export const ESCENAS_X_CONTROL = [
  // ======================================================= RADARES Y VELOCIDAD =======================================================
  { id: 'KM-01', ...g, lado: 'F', corto: 'Frenazo ante el radar', titulo: 'Un radar fijo y el de atrás pegado', dur: 30, via: { ...AUT, vmax: 100 }, radar: [{ que: 'cabina', u: 20, der: 14.2 }], vial: [{ que: 'senal', u: -130, tipos: ['S-991b'] }],
    norma: 'RGC arts. 53.1 (no reducir de golpe), 54.1 (distancia) y 48 (límites)', fuente: 'Norma',
    mirada: { t: 3.4, pista: 'Limitada a 100. Mira también el espejo', donde: 'B', conflicto: 'Llevas un coche detrás. Si frenas de golpe al ver el radar, el problema es él.', falsas: ['D', 'E', { u: -130, der: 14 }] },
    variantes: [
      { n: 'Bien: vas al límite y no tocas nada', ok: true, cola: 4,
        actuan: [TU({ guion: [AL_FRENTE(0, 4.6)] })],
        actores: [A({ u: -262, v: 98, vel: 98, atento: false, plan: [marca({ u: -170 }, 've'), marca({ u: 14 }, 'pasa'), marca({ u: 110 }, 'acaba')] }), coche('B', { u: -312, v: 98, vel: 98, color: ROJO, modelo: 'megane2' }), ...LEJOS],
        textos: { inicio: 'Autovía limitada a 100. Vas a 98 y llevas un coche detrás.', 'A:ve': 'Señal de control de velocidad. Miras el cuadro: 98. No hay nada que corregir.', 'A:pasa': 'Pasas sin tocar el freno, y el de atrás ni se entera.', fin: 'Si vas al límite, un radar no cambia nada. La cifra es la misma con él y sin él.' } },
      { n: 'Mal: de 118 a 70 en un momento', ok: false, res: 'El de atrás frena a fondo', cola: 5,
        actuan: [TU({ guion: [AL_FRENTE(0, 3.6), DETRAS_DE(4.6, 8)] })],
        actores: [A({ u: -262, v: 118, vel: 118, exceso: true, atento: false, plan: [marca({ u: -170 }, 've'), { cuando: { u: -92 }, haz: 'frena', dec: 6.6, hasta: 66, suceso: 'clava' }, marca({ u: 14 }, 'pasa'), { haz: 'vel', v: 96 }, marca({ u: 60 }, 'acaba')] }), coche('B', { u: -293, v: 118, vel: 118, exceso: true, color: ROJO, modelo: 'megane2', reac: 0.9 }), ...LEJOS],
        textos: { inicio: 'Autovía limitada a 100. Vas a 118 y llevas un coche detrás.', 'A:ve': 'Señal de control de velocidad. Tú sigues a 118.', 'A:clava': 'Ves la cabina y clavas el freno: de 118 a menos de 70.', 'A:pasa': 'El de atrás no lo esperaba y ha tenido que frenar a fondo.', fin: 'Reducir de golpe sin motivo está prohibido cuando pone en peligro a los demás. El fallo empezó antes: ir a 118 en un tramo de 100.' } },
    ] },
  { id: 'KM-02', ...g, lado: 'T', corto: 'Radar de tramo', titulo: 'El radar de tramo mide la media', dur: 34, via: { ...AUT, vmax: 100, vista: 330 }, radar: [{ que: 'tramo', u: -230 }, { que: 'tramo', u: 190 }], media: { de: 'A', u0: -230, u1: 190, km: 8, limite: 100 }, vial: [{ que: 'senal', u: -275, tipos: ['S-991b'] }],
    norma: 'RGC art. 48 (límites). El margen técnico de los aparatos está en la Orden ICT/155/2020, anexo XII', fuente: 'Norma y cuenta propia',
    mirada: { t: 2.6, pista: 'Un pórtico con cámaras sobre la autovía', donde: { u: -230, der: 6 }, conflicto: 'Aquí empieza el tramo: apuntan a qué hora entras. Al otro lado hay otro pórtico que apunta a qué hora sales.', falsas: ['B', 'D', 'E'] },
    variantes: [
      { n: 'Bien: al límite desde el principio', ok: true, cola: 4,
        actores: [A({ u: -300, v: 98, vel: 98, atento: false, plan: [marca({ u: -230 }, 'entra'), marca({ u: -40 }, 'mitad'), marca({ u: 190 }, 'sale')] }), ...CERCA2],
        textos: { inicio: 'Autovía limitada a 100, con control por tramo.', 'A:entra': 'Entras en el tramo a 98. Una cámara apunta tu matrícula y la hora.', 'A:mitad': 'Resumimos ocho kilómetros en unos segundos. Tú no haces nada especial.', 'A:sale': 'Media: 98. Sale sola.', fin: 'El control de velocidad del coche ayuda: lo pones a 100 y te olvidas de la cuenta.' } },
      { n: 'Mal: 120 casi todo y 80 al final', ok: false, res: 'La media sale a 107', cola: 5,
        actores: [A({ u: -300, v: 119, vel: 119, exceso: true, atento: false, plan: [marca({ u: -230 }, 'entra'), marca({ u: -40 }, 'mitad'), { cuando: { u: 36 }, haz: 'frena', dec: 3, hasta: 80, suceso: 'baja' }, marca({ u: 190 }, 'sale')] }), ...CERCA2],
        textos: { inicio: 'Autovía limitada a 100, con control por tramo.', 'A:entra': 'Entras en el tramo a 119. Una cámara apunta tu matrícula y la hora.', 'A:mitad': 'Seis de los ocho kilómetros, a esa velocidad.', 'A:baja': '«Los dos últimos a 80 y ya está.»', 'A:sale': 'Media: 107. No está arreglado.', fin: 'Cuenta el tiempo de todo el tramo, no cómo pasas por debajo del pórtico. Seis kilómetros a 120 y dos a 80 dan 107 de media.' } },
    ] },
  { id: 'KM-03', ...g, lado: 'F', corto: 'Láser portátil', titulo: 'Un radar pequeño, sobre un trípode', dur: 28, via: { ...CONV, linea: [[Infinity, 'discontinua']] }, radar: [{ que: 'tripode', u: 24, der: 6.3 }],
    norma: 'RGC art. 48 (límites). Margen técnico: Orden ICT/155/2020, anexo XII', fuente: 'Norma y consejo',
    mirada: { t: 4.4, pista: 'Carretera de 90. Algo pequeño en la orilla', donde: { u: 24, der: 6.3 }, conflicto: 'Es un medidor de velocidad portátil. Casi no se ve, y a quien va bien le da lo mismo.', falsas: ['B', 'D', { u: 30, der: -7 }] },
    variantes: [
      { n: 'Bien: vas a 88 y sigues', ok: true, cola: 4,
        actores: [A({ u: -170, v: 88, vel: 88, atento: false, plan: [marca({ u: -95 }, 've'), marca({ u: 22 }, 'mide'), marca({ u: 100 }, 'acaba')] }), ...FRENTE],
        textos: { inicio: 'Carretera convencional limitada a 90. Vas a 88.', 'A:ve': 'En la orilla hay un trípode bajo. Desde el coche casi no se distingue.', 'A:mide': 'Mide 88. Sigues igual que ibas.', fin: 'Hay radares del tamaño de una caja de zapatos: en trípode, en la barrera o dentro de un coche. No hace falta buscarlos si respetas el límite.' } },
      { n: 'Mal: «los radares están avisados»', ok: false, res: 'A 110 en una carretera de 90', cola: 5,
        fichas: [{ en: [24, 6.3], alto: 1.9, desde: 'A:mide', titulo: '110 km/h', lineas: ['Límite: 90 km/h'], tono: 'mal' }],
        actores: [A({ u: -170, v: 110, vel: 110, exceso: true, atento: false, plan: [marca({ u: -95 }, 've'), marca({ u: 22 }, 'mide'), marca({ u: 125 }, 'acaba')] }), ...FRENTE],
        textos: { inicio: 'Carretera convencional limitada a 90. Vas a 110: «los radares están avisados».', 'A:ve': 'En la orilla hay un trípode bajo. Ni lo ves.', 'A:mide': 'Mide 110. Y aunque no estuviera, vas a 20 por encima.', fin: 'No cuentes con que te avisen. El límite se pone por la carretera: cruces, curvas y gente que viene de frente.' } },
    ] },
  { id: 'KM-04', ...g, corto: 'Avisador, detector, inhibidor', titulo: 'Tres aparatos: uno vale y dos no', dur: 44, via: CALLE, vial: CONOS,
    norma: 'RGC art. 18.3; LTSV arts. 76.g (detector), 77.h (inhibidor), 80.1, 80.2.c y anexo II', fuente: 'Norma',
    mirada: { t: 2.4, pista: 'El agente mira el salpicadero', donde: 'A', conflicto: 'Llevas un aparato en el coche. Lo que importa es qué hace: avisar, detectar o estropear la medida.', falsas: ['B', 'G3', 'G4'] },
    variantes: [
      { n: 'Bien: solo avisa de posiciones', ok: true, cola: 5, aparato: { de: 'A', que: 'avisador' },
        actuan: [TU({ ventana: 1, guion: [QV(1.6, 5.4), queda({ cam: [2.75, 1.95, 0.75], ve: [0.5, 1.05, -0.1] })(5.8, 11), QV(11.4, 14), { haz: 'acerca', t: 6, a: { de: 'A', p: [0.52, -0.06] }, alto: 1.03, mano: 1, dur: 4 }] }), HV([{ haz: 'habla', t: 2.2, a: BOCA, dur: 3 }, { haz: 'mira', t: 7, a: { de: 'A', p: [0.62, 0] }, dur: 3 }, { haz: 'siga', t: 14, dur: 2.6, lado: 1, cam: false }])],
        actores: [YA_DIA([at(2, 'mira'), at(7, 'esto'), ...SALE({ t: 14.6 })]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de día. El agente mira el salpicadero.', 'A:mira': '«¿Ese aparato qué es?»', 'A:esto': 'Un avisador: lleva una lista de sitios donde suele haber radares. Es legal.', 'A:sigue': 'Todo en orden. Sigues.', fin: 'El avisador compara tu posición con una lista, como hace el navegador. No detecta nada ni estorba al radar.' } },
      { n: 'Mal: un detector en la guantera', ok: false, res: '200 € y 3 puntos', cola: 6,
        fichas: [ficha('A:multa', null, 'Detector de radares', ['Prohibido también llevarlo', '!200 € y 3 puntos'], 'mal', FV)],
        actuan: [TU({ ventana: 1, guion: [QV(1.6, 23), { haz: 'acerca', t: 6, a: { de: 'A', p: [0.72, 0.3] }, alto: 0.86, mano: 1, dur: 2.2, ...VENT }, { haz: 'entrega', t: 9.2, a: BOCA, alto: 1.1, que: 'detector', dur: 2.4, ...VENT }] }), HV([{ haz: 'habla', t: 2.2, a: BOCA, dur: 3 }, { haz: 'recibe', t: 9.2, a: BOCA, alto: 1.12, que: 'detector', dur: 2.4 }, { haz: 'ensena', que: 'detector', dur: 7, a: { de: 'A', p: [0.2, -1.1] }, alto: 1.15 }])],
        actores: [YA_DIA([at(2, 'mira'), at(6.4, 'esto'), at(12, 'multa'), at(18, 'acaba')]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de día. El agente mira el salpicadero.', 'A:mira': '«¿Lleva algún aparato para radares?»', 'A:esto': '«Un detector, pero guardado y apagado.»', 'A:multa': 'Da igual: la norma prohíbe llevarlo en el coche, no solo usarlo.', fin: 'El detector capta la señal del radar y por eso está prohibido. Guardarlo en la guantera no lo arregla.' } },
      { n: 'Mal: un inhibidor en la rejilla', ok: false, res: '6.000 € y 6 puntos', cola: 6, aparato: { de: 'A', que: 'inhibidor' },
        fichas: [{ en: 'A', alto: 1.75, desde: 'A:multa', titulo: 'Inhibidor de radares', lineas: ['Estropea la medida', '!6.000 € y 6 puntos'], tono: 'mal' }],
        actuan: [TU({ ventana: 1, guion: [{ haz: 'mira', t: 7, giro: -10, dur: 5, cam: [5.4, 1.5, -2.2], ve: [2, 0.7, 0] }] }), HV([{ haz: 'habla', t: 2.2, a: BOCA, dur: 3 }, { haz: 'anda', t: 5.6, a: [{ de: 'A', p: [2.0, -1.55] }, { de: 'A', p: [2.95, -0.75] }], cam: [5.4, 1.5, -2.2], ve: [2, 0.7, 0], de: 'A' }, { haz: 'gira', hacia: { de: 'A', p: [2.1, 0] } }, { haz: 'agacha', a: { de: 'A', p: [2.1, 0.1] }, dur: 6, cam: [5.4, 1.5, -2.2], ve: [2, 0.7, 0], de: 'A' }])],
        actores: [YA_DIA([at(2, 'mira'), at(6.4, 'esto'), at(12, 'multa'), at(18, 'acaba')]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de día. El agente mira el salpicadero.', 'A:mira': '«¿Lleva algún aparato para radares?»', 'A:esto': 'Dices que no, pero se ve algo detrás de la rejilla.', 'A:multa': 'Un inhibidor: manda una señal para que el radar no pueda medir. Es la infracción más cara de las tres.', fin: 'Avisar de posiciones, sí. Detectar el radar o estropear su medida, no.' } },
    ] },
  { id: 'KM-05', ...g, lado: 'T', corto: 'Ráfagas para avisar', titulo: 'Has pasado un control y vienen coches de frente', dur: 28, via: { ...CONV, vista: 300, linea: [[Infinity, 'continua']] }, radar: [{ que: 'tripode', u: -62, der: -6.4, s: -1 }],
    norma: 'RGC arts. 18.3 (prohíbe hacer señales para eludir la vigilancia), 100.2 y 109.3 (para qué valen las ráfagas)', fuente: 'Norma',
    mirada: { t: 3.4, pista: 'Un coche de policía en la otra orilla', donde: 'G1', conflicto: 'Miden la velocidad a los que vienen de frente. No es asunto tuyo: sigue atento a tu carril.', falsas: ['B', 'E', { u: -20, der: 7 }] },
    variantes: [
      { n: 'Bien: no haces señales', ok: true, cola: 4,
        actores: [A({ u: -160, v: 80, vel: 80, atento: false, plan: [marca({ u: -112 }, 've'), marca({ u: 14 }, 'cruza'), marca({ u: 110 }, 'acaba')] }), ...DEFRENTE()],
        textos: { inicio: 'Vas a 80 por una convencional.', 'A:ve': 'Al otro lado hay un control: mide a los que vienen hacia ti.', 'A:cruza': 'Llegan dos coches de frente. Sigues con las cortas y a lo tuyo.', fin: 'Las ráfagas sirven para avisar de un peligro o evitar un accidente. Un control no es ninguna de las dos cosas.' } },
      { n: 'Mal: das ráfagas a los de frente', ok: false, res: 'Multa para ti y un frenazo enfrente', cola: 5,
        actores: [A({ u: -160, v: 80, vel: 80, atento: false, faros: ['cruce', ['A:avisa', 'largas'], ['A:r1', 'cruce'], ['A:r2', 'largas'], ['A:r3', 'cruce'], ['A:r4', 'largas'], ['A:r5', 'cruce']], plan: [marca({ u: -112 }, 've'), marca({ u: 4 }, 'avisa'), ...[1, 2, 3, 4, 5].map(i => marca({ tras: 'A:avisa', mas: i * 0.32 }, 'r' + i)), marca({ u: 135 }, 'acaba')] }), ...DEFRENTE(true)],
        textos: { inicio: 'Vas a 80 por una convencional.', 'A:ve': 'Al otro lado hay un control: mide a los que vienen hacia ti.', 'A:avisa': 'Das ráfagas para avisar a los de frente.', 'C:clava': 'El primero no sabe qué pasa y frena de golpe. El que lo seguía se le echa encima.', fin: 'Está prohibido hacer señales para que otros eludan la vigilancia. Y además despistas a quien viene bien.' } },
    ] },
  { id: 'KM-06', ...g, lado: 'T', corto: 'El panel baja el límite', titulo: 'Autovía de 120 y el panel dice 80', dur: 30, ambiente: 'lluvia', via: { ...AUT, vmax: 120, firme: 'mojado' }, radar: [{ que: 'cabina', u: 30, der: 14.2 }], vial: [{ que: 'panel', u: -120, s: 1, paginas: [{ luz: ['limite:80', 'peligro'], texto: ['LLUVIA', 'MODERE VELOCIDAD'] }] }],
    norma: 'RGC arts. 133.1 (orden de las señales), 142.1 (obligación de cumplirlas) y 53.1 (reducir poco a poco)', fuente: 'Norma',
    mirada: { t: 2.6, pista: 'Llueve y hay algo encendido sobre la autovía', donde: { u: -120, der: 6 }, conflicto: 'El panel pone 80. Desde ahí el límite es 80, aunque las señales fijas digan 120.', falsas: ['D', 'E', 'B'] },
    variantes: [
      { n: 'Bien: bajas poco a poco a 80', ok: true, cola: 4,
        actores: [A({ u: -290, v: 112, vel: 112, atento: false, plan: [marca({ u: -232 }, 've'), { cuando: { u: -226 }, haz: 'vel', v: 78 }, marca({ u: -100 }, 'cumple'), marca({ u: 60 }, 'acaba')] }), coche('C', { u: -120, v: 78, vel: 78, color: VERDE, modelo: 'ibiza_1996', atento: false, faros: 'cruceTras' }), coche('B', { u: -345, v: 112, vel: 112, color: ROJO, modelo: 'megane2' }), coche('D', { sentido: -1, carril: 1, u: 170, v: 82, vel: 82, color: GRIS }), coche('E', { sentido: -1, carril: 1, u: 80, v: 82, vel: 82, color: NARANJA })],
        textos: { inicio: 'Llueve. Autovía de 120.', 'A:ve': 'Un panel luminoso marca 80. Manda más que la señal fija.', 'A:cumple': 'Sueltas el acelerador con tiempo y pasas a 79. El de delante también va a 80.', fin: 'La señal luminosa que cambia según el tráfico o el tiempo pasa por delante de la fija. Y el radar mide con ese límite.' } },
      { n: 'Mal: «el radar está para 120»', ok: false, res: 'Frenazo sobre mojado', cola: 5,
        actores: [A({ u: -290, v: 118, vel: 118, atento: false, reac: 0.4, plan: [marca({ u: -225 }, 've'), marca({ u: -100 }, 'pasa'), { cuando: { cerca: ['C', 38] }, haz: 'frena', dec: 6, hasta: 72, suceso: 'clava' }, tras('A:clava', 6, 'acaba')] }), coche('C', { u: -120, v: 78, vel: 78, color: VERDE, modelo: 'ibiza_1996', atento: false, faros: 'cruceTras' }), coche('B', { u: -372, v: 112, vel: 112, color: ROJO, modelo: 'megane2' }), coche('D', { sentido: -1, carril: 1, u: 170, v: 82, vel: 82, color: GRIS }), coche('E', { sentido: -1, carril: 1, u: 80, v: 82, vel: 82, color: NARANJA })],
        textos: { inicio: 'Llueve. Autovía de 120.', 'A:ve': 'Un panel luminoso marca 80. «Eso es un consejo; el radar está para 120.»', 'A:pasa': 'No es un consejo: desde el panel, el límite es 80. Tú vas a 118.', 'A:clava': 'El de delante sí ha bajado a 80. Frenas a fondo con el suelo mojado.', fin: 'El panel manda sobre la señal fija, y lo pone alguien que está viendo la carretera en ese momento.' } },
    ] },
  // ======================================================= CONTROL POLICIAL =======================================================
  { id: 'PO-01', ...g, ...NOCHE, lado: 'T', corto: 'Llegas al control', titulo: 'Luces azules y conos al fondo', dur: 34, via: { ...CALLE, vista: 130 }, vial: CONOS, mesa: MESA,
    norma: 'RGC arts. 141.1 (órdenes de los agentes), 46.1.a (moderar la velocidad) y 53.1; LO 4/2015 art. 17', fuente: 'Norma',
    mirada: { t: 3, pista: 'Algo brilla en azul al fondo', donde: 'G1', conflicto: 'Hay un control: un carril cerrado con conos y agentes a pie. Baja la velocidad ya, no al llegar.', falsas: ['D', 'G4', 'B'] },
    variantes: [
      { n: 'Bien: bajas pronto y sigues la seña', ok: true, cola: 3,
        actuan: [agente('G', [-30.5, 4.1], { planos: false, modelo: 'adulto3', guion: [{ haz: 'siga', lado: -1, tras: 'A:uno', dur: 8 }] }), M()],
        actores: [A({ carril: 2, u: -128, v: 48, vel: 48, atento: false, plan: [marca({ u: -108 }, 've'), { haz: 'vel', v: 28 }, marca({ u: -76 }, 'uno'), { haz: 'vel', v: 20 }, marca({ u: -34 }, 'pasa'), { cuando: { u: 26 }, haz: 'vel', v: 44 }, marca({ u: 34 }, 'acaba')] }), coche('B', { carril: 2, u: -160, v: 46, vel: 46, color: ROJO, modelo: 'megane2' }), PASAN[1], ...PATRULLAS],
        textos: { inicio: 'De noche, por una avenida. Al fondo hay luces azules.', 'A:ve': 'Es un control. Sueltas el acelerador con tiempo y dejas las cortas.', 'A:uno': 'El carril derecho está cerrado con conos. Vas despacio por el que queda.', 'A:pasa': 'El agente te hace seña de seguir: sigues, sin pararte.', fin: 'En un control manda el agente: si te dice que entres, entras; si te dice que sigas, sigues. La mayoría acaba así.' } },
      { n: 'Mal: llegas deprisa y clavas el freno', ok: false, res: 'El de atrás casi se te echa encima', cola: 4,
        actuan: [TU({ guion: [DETRAS_DE(5, 4.4)] }), agente('G', [-30.5, 4.1], { planos: false, modelo: 'adulto3', guion: [{ haz: 'alto', tras: 'A:clava', dur: 5 }] }), M()],
        actores: [A({ carril: 2, u: -128, v: 50, vel: 50, atento: false, plan: [marca({ u: -108 }, 've'), marca({ u: -70 }, 'tarde'), { cuando: { u: -56 }, haz: 'frena', dec: 6.8, hasta: 0, suceso: 'clava' }, quieto({ tras: 'A:clava', mas: 6 }), { haz: 'vel', v: 18 }, marca({ tras: 'A:clava', mas: 7 }, 'acaba')] }), coche('B', { carril: 2, u: -147, v: 50, vel: 50, color: ROJO, modelo: 'megane2', reac: 0.8 }), PASAN[1], ...PATRULLAS],
        textos: { inicio: 'De noche, por una avenida. Al fondo hay luces azules.', 'A:ve': 'Ves las luces, pero sigues a 50.', 'A:clava': 'Estás encima de los conos y clavas el freno.', 'B:frenazo': 'El de atrás tampoco lo esperaba.', fin: 'Las luces se veían desde lejos. Con agentes a pie y conos hay que ir despacio antes de llegar.' } },
    ] },
  { id: 'PO-02', ...g, ...NOCHE, corto: 'Parado junto al agente', titulo: 'Te mandan parar en el control', dur: 58, via: CALLE, vial: CONOS, mesa: MESA,
    norma: 'RGC arts. 141.1 (órdenes de los agentes) y 69 (quedarse dentro, cuando te para un coche policial). Las manos a la vista y la luz de dentro son consejo, no un artículo', fuente: 'Norma y consejo',
    mirada: { t: 4, pista: 'Un agente mueve el brazo', donde: { u: -30.5, der: 4.1 }, conflicto: 'Te manda entrar entre los conos. El carril derecho es para los que paran.', falsas: ['D', 'G4', 'B'] },
    variantes: [
      { n: 'Bien: motor apagado y avisas antes', ok: true, cola: 4, aparato: { de: 'A', que: 'plafon', desde: 'A:apaga', hasta: 'A:sigue' },
        actuan: [TU({ guion: [QV(17.4, 30), ventana, { haz: 'habla', t: 18.4, a: VENP, dur: 2.6, ...VENT }, { haz: 'acerca', t: 22, a: { de: 'A', p: [0.72, 0.3] }, alto: 0.86, mano: 1, dur: 2.4, ...VENT }, { haz: 'entrega', a: BOCA, alto: 1.1, que: 'papeles', dur: 2.2, ...VENT }] }), H([{ haz: 'recibe', t: 24.4, a: BOCA, alto: 1.12, que: 'papeles', dur: 2.2 }, { haz: 'siga', tras: 'A:sigue', dur: 2.4, lado: 1, cam: false }], { lleva: { que: 'linterna', hasta: 23.6 } }), G(), M()],
        actores: [LLEGA({ faros: ['cruce', ['A:apaga', 'posicion'], ['A:sigue', 'cruce']], motorApagado: 'A:apaga', plan: [...ENTRA(), tras('A:para', 1, 'apaga'), at(18.6, 'avisas'), at(24.6, 'da'), ...SALE({ t: 30 })] }), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Hay un control y el agente te manda entrar entre los conos.', 'A:entraControl': 'Entras despacio y paras donde te señalan.', 'A:apaga': 'Motor apagado, luz de dentro y ventanilla abajo. Las manos, a la vista.', 'A:avisas': '«Los papeles están en la guantera.» Primero lo dices.', 'A:da': 'Y luego los coges, sin prisas.', 'A:sigue': 'Buen viaje.', fin: 'El agente no sabe quién eres. Si ve tus manos y le avisas de lo que vas a hacer, todo va más tranquilo.' } },
      { n: 'Mal: rebuscas debajo del asiento', ok: false, res: 'El agente se pone en guardia', cola: 4,
        actuan: [TU({ guion: [{ haz: 'rebusca', t: 14.4, dur: 6.4, cam: [2.4, 1.75, -1.6], ve: [0.2, 1.0, -0.35] }, { haz: 'pose', que: 'visibles', t: 21.6, dur: 7, cam: [2.4, 1.75, -1.6], ve: [0.2, 1.0, -0.35] }] }), H([{ haz: 'alto', t: 17.6, dur: 3.6, cam: false }], { lleva: { que: 'linterna' } }), G(), M()],
        actores: [LLEGA({ faros: ['cruce', ['A:apaga', 'posicion']], motorApagado: 'A:apaga', plan: [...ENTRA(), tras('A:para', 1.4, 'apaga'), at(18, 'alto'), at(22.6, 'manos'), at(27, 'acaba')] }), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Hay un control y el agente te manda entrar entre los conos.', 'A:entraControl': 'Entras despacio y paras donde te señalan.', 'A:apaga': 'Sin decir nada, te agachas a rebuscar debajo del asiento.', 'A:alto': 'Desde fuera no se ve qué coges. El agente se detiene y te da el alto.', 'A:manos': 'Tiene que pedirte que enseñes las manos.', fin: 'Quizá solo buscabas la cartera, pero él no lo sabe. Espera quieto y avisa antes de coger algo.' } },
      { n: 'Mal: te bajas sin que te lo pidan', ok: false, res: 'De vuelta al coche', cola: 4,
        actuan: [TU({ guion: [{ haz: 'abre', puerta: 'cond', t: 13.8 }, { haz: 'baja', puerta: 'cond' }, { haz: 'espera', dur: 2.6 }, { haz: 'sube', puerta: 'cond' }, { haz: 'cierra', puerta: 'cond' }] }), agente('H', [11.8, 3.8], { lleva: { que: 'linterna' }, planos: false, guion: [{ haz: 'alto', t: 6.5, dur: 3 }, { haz: 'alto', t: 15.4, dur: 5 }] }), G(), M()],
        actores: [LLEGA({ faros: ['cruce', ['A:apaga', 'posicion']], motorApagado: 'A:apaga', plan: [...ENTRA(), tras('A:para', 1, 'apaga'), at(18.2, 'alto'), at(23, 'dentro'), at(27, 'acaba')] }), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Hay un control y el agente te manda entrar entre los conos.', 'A:entraControl': 'Entras despacio y paras donde te señalan.', 'A:apaga': 'Nada más parar, abres la puerta y te bajas.', 'A:alto': 'El agente te da el alto: a tu lado pasan coches y él no sabe qué quieres.', 'A:dentro': 'Vuelves a entrar.', fin: 'Quédate dentro hasta que te digan otra cosa. Si hay que bajar, te lo pide él.' } },
    ] },
  { id: 'PO-03', ...g, corto: 'Los papeles', titulo: '«Buenos días, la documentación»', dur: 44, via: CALLE, vial: CONOS,
    norma: 'LTSV arts. 59.1 y 59.2 (qué se lleva y se enseña) y RGV art. 26.1 (permiso de circulación y tarjeta ITV)', fuente: 'Norma',
    mirada: { t: 2.4, pista: 'El agente espera junto a tu ventanilla', donde: { u: 7.9, der: 3.85 }, conflicto: 'Te pide la documentación: la tuya y la del coche.', falsas: ['B', 'G3', 'G4'] },
    variantes: [
      { n: 'Bien: los tres, en papel o en el móvil', ok: true, cola: 4,
        fichas: [ficha('A:tres', 'A:movil', 'Lo que te piden', ['1. Permiso de conducir', '2. Permiso de circulación', '3. Tarjeta de la ITV'], 'info', FV)],
        actuan: [TU({ ventana: 1, guion: [QV(1.2, 18.6), { haz: 'entrega', t: 5.2, a: BOCA, alto: 1.1, que: 'papeles', dur: 2.4, ...VENT }, { haz: 'ensena', t: 12.2, a: BOCA, alto: 1.14, que: 'movil', dur: 4, ...VENT }] }), HV([{ haz: 'habla', t: 1.6, a: BOCA, dur: 2.4 }, { haz: 'recibe', t: 5.2, a: BOCA, alto: 1.12, que: 'papeles', dur: 2.4 }, { haz: 'ensena', que: 'papeles', dur: 4, a: { de: 'A', p: [0.15, -1.1] }, alto: 1.2 }, { haz: 'mira', a: BOCA, t: 12.6, dur: 3 }, { haz: 'siga', t: 19, dur: 2.4, lado: 1, cam: false }])],
        actores: [YA_DIA([at(1.4, 'pide'), at(6, 'tres'), at(12, 'movil'), ...SALE({ t: 19 })]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de documentación, de día.', 'A:pide': '«Buenos días. La documentación, por favor.»', 'A:tres': 'Tu permiso y los dos papeles del coche. En esa lista no está el recibo del seguro.', 'A:movil': 'Si los llevas en la aplicación oficial de la DGT, también vale enseñarlos ahí.', 'A:sigue': 'Todo en regla. Buen viaje.', fin: 'Ten los tres en el mismo sitio, o la aplicación abierta antes de salir. Se tarda un minuto.' } },
      { n: 'Mal: buscas el recibo del seguro', ok: false, res: 'Mucho rato para nada', cola: 4,
        actuan: [TU({ ventana: 1, guion: [QV(1.2, 23), { haz: 'acerca', t: 5, a: { de: 'A', p: [0.72, 0.3] }, alto: 0.86, mano: 1, dur: 3, ...VENT }, { haz: 'rebusca', dur: 7, ...VENT }] }), HV([{ haz: 'habla', t: 1.6, a: BOCA, dur: 2.4 }, { haz: 'habla', t: 16, a: BOCA, dur: 3 }])],
        actores: [YA_DIA([at(1.4, 'pide'), at(5.4, 'busca'), at(10.6, 'nada'), at(16, 'explica'), at(20, 'acaba')]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de documentación, de día.', 'A:pide': '«Buenos días. La documentación, por favor.»', 'A:busca': '«Espere, que busco el recibo del seguro.»', 'A:nada': 'Guantera, puerta, debajo del asiento… Y no aparece.', 'A:explica': '«Si no se lo he pedido.»', fin: 'Se piden tres cosas: permiso de conducir, permiso de circulación y tarjeta de la ITV.' } },
      { n: 'Mal: una foto del carné en el móvil', ok: false, res: 'Una foto no acredita nada', cola: 4,
        actuan: [TU({ ventana: 1, guion: [QV(1.2, 19), { haz: 'ensena', t: 5.2, a: BOCA, alto: 1.14, que: 'movil', dur: 6, ...VENT }] }), HV([{ haz: 'habla', t: 1.6, a: BOCA, dur: 2.4 }, { haz: 'mira', t: 5.6, a: BOCA, dur: 3 }, { haz: 'escribe', t: 11.4, dur: 6, ...VENT }], { lleva: undefined })],
        actores: [YA_DIA([at(1.4, 'pide'), at(5.4, 'foto'), at(11, 'apunta'), at(16, 'acaba')]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de documentación, de día.', 'A:pide': '«Buenos días. La documentación, por favor.»', 'A:foto': 'Enseñas una foto del carné que tenías en la galería.', 'A:apunta': 'Eso no es el permiso. El agente toma nota de que no lo llevas.', fin: 'Vale el documento o la aplicación oficial, que se comprueba al momento. Una foto la puede tener cualquiera.' } },
    ] },
  { id: 'PO-04', ...g, ...NOCHE, corto: 'Soplas dos veces', titulo: 'La primera prueba da positivo: hay una segunda', dur: 60, via: CALLE, vial: CONOS, mesa: MESA,
    norma: 'RGC arts. 20 (límites), 21, 23.1 (segunda prueba), 23.2 (10 minutos como mínimo), 23.3 (alegaciones) y 25.1', fuente: 'Norma',
    mirada: { t: 2, pista: 'El agente acerca algo a tu ventanilla', donde: { u: 7.9, der: 3.85 }, conflicto: 'Es el etilómetro. Hacerse la prueba es obligatorio para quien conduce.', falsas: ['B', 'G3', 'D'] },
    variantes: [
      { n: 'Bien: esperas y soplas otra vez', ok: true, cola: 4,
        fichas: [ficha('A:primera', 'A:baja', '0,31 mg/l', ['Límite: 0,25', 'Habrá segunda prueba'], 'ojo', FV), ficha('A:pasan', 'A:otra', 'Han pasado 12 minutos', ['Lo mínimo son 10'], 'info'), ficha('A:segunda', null, '0,29 mg/l', ['Límite: 0,25', '!500 € y 4 puntos'], 'mal')],
        actuan: [TU({ ventana: 1, guion: [QV(1.6, 12.4), QP(27.6, 49), { haz: 'sopla', t: 3, dur: 3.4, ...VENT }, { haz: 'abre', t: 13, puerta: 'cond' }, { haz: 'baja', puerta: 'cond', dur: 2.6 }, { haz: 'cierra', puerta: 'cond' }, { haz: 'anda', a: [{ de: 'A', p: [3.3, -1.3] }, [11.6, 7.2], [12.9, 9.15]], vel: 5 }, { haz: 'gira', hacia: 180 }, { haz: 'sopla', t: 33.4, dur: 3.4, a: BOCA2, alto: 1.5, ...PLANO }, { haz: 'habla', t: 41, dur: 3, a: HP, alto: 1.4, ...PLANO }] }),
          HV([{ haz: 'acerca', t: 2.2, a: BOCA, alto: 1.14, que: 'etilometro', dur: 4.8 }, { haz: 'habla', a: BOCA, dur: 3 }, { haz: 'anda', t: 13.6, a: [[11.2, 3.95], [11.7, 6.6], [11.6, 9.15]] }, { haz: 'gira', hacia: 0 }, { haz: 'acerca', t: 32.8, a: BOCA2, alto: 1.5, que: 'etilometro', dur: 4.4 }, { haz: 'escribe', t: 40.6, dur: 5 }], { lleva: { que: 'etilometro', hasta: 40 }, lectura: [[6.4, 0, '0,31'], [26, 0, '--'], [36.8, 0, '0,29']] }), M()],
        actores: [YA([at(2.6, 'sopla'), at(6.6, 'primera'), at(12.4, 'baja'), at(20.6, 'espera'), at(27.6, 'pasan'), at(32.6, 'otra'), at(37, 'segunda'), at(41.4, 'alega'), at(46, 'acaba')]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Vuelves de cenar. Has bebido vino.', 'A:sopla': 'Soplas: seguido y sin parar hasta que te avisen.', 'A:primera': '0,31. Pasa del límite. El agente te dice que habrá una segunda prueba.', 'A:baja': 'Bajas cuando te lo pide y esperas en la acera.', 'A:espera': 'Entre una y otra tienen que pasar 10 minutos como mínimo. Puedes mirarlo tú también.', 'A:otra': 'Soplas otra vez.', 'A:segunda': '0,29. Confirmado.', 'A:alega': 'Si quieres alegar algo, pides que quede escrito.', fin: 'El coche se queda, salvo que lo lleve otra persona que pueda conducir. Y no cuentes con que baje mientras esperas.' } },
      { n: 'Mal: te vas al bar mientras tanto', ok: false, res: 'La prueba no ha terminado', cola: 4,
        fichas: [ficha('A:primera', 'A:baja', '0,31 mg/l', ['Límite: 0,25', 'Habrá segunda prueba'], 'ojo', FV)],
        actuan: [TU({ ventana: 1, guion: [QV(1.6, 12.4), { haz: 'sopla', t: 3, dur: 3.4, ...VENT }, { haz: 'abre', t: 13, puerta: 'cond' }, { haz: 'baja', puerta: 'cond', dur: 2.6 }, { haz: 'cierra', puerta: 'cond' }, { haz: 'anda', a: [{ de: 'A', p: [3.3, -1.3] }, [11.6, 7.2], [13, 9.1], [20.5, 9.5]], vel: 5 }, { haz: 'gira', hacia: [12.4, 9.1] }, { haz: 'espera', dur: 1.6 }, { haz: 'anda', a: [[13.4, 9.1]], vel: 4 }] }),
          HV([{ haz: 'acerca', t: 2.2, a: BOCA, alto: 1.14, que: 'etilometro', dur: 4.8 }, { haz: 'habla', a: BOCA, dur: 3 }, { haz: 'anda', t: 13.6, a: [[11.2, 3.95], [11.7, 6.6], [12, 9.1]] }, { haz: 'gira', hacia: 0 }, { haz: 'alto', tras: 'A:marchas', mas: 1.4, dur: 3.4 }], { lleva: { que: 'etilometro' }, lectura: [[6.4, 0, '0,31']] }), M()],
        actores: [YA([at(2.6, 'sopla'), at(6.6, 'primera'), at(12.4, 'baja'), at(21.6, 'marchas'), at(26.4, 'alto'), at(32, 'acaba')]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Vuelves de cenar. Has bebido vino.', 'A:sopla': 'Soplas: seguido y sin parar hasta que te avisen.', 'A:primera': '0,31. Pasa del límite. El agente te dice que habrá una segunda prueba.', 'A:baja': 'Te pide que esperes en la acera.', 'A:marchas': '«Diez minutos… me voy a tomar algo.»', 'A:alto': 'El agente te hace volver. Sigues obligado a terminar la prueba.', fin: 'Son 10 minutos como mínimo, y se pasan allí. Comer o beber mientras tanto solo te complica las cosas.' } },
    ] },
  { id: 'PO-05', ...g, ...NOCHE, corto: 'Pides análisis de sangre', titulo: 'Has dado positivo y quieres una prueba de sangre', dur: 56, via: CALLE, vial: CONOS, mesa: MESA,
    norma: 'RGC arts. 22.1 y 23.3 (contraste a petición tuya), 23.4 (traslado e importe), 26 y 25.2; LTSV art. 14.5', fuente: 'Norma',
    mirada: { t: 2.4, pista: 'Estás en la acera, junto a la mesa', donde: { u: 11.8, der: 9.15 }, conflicto: 'Toca la segunda prueba. El análisis de sangre se puede pedir, pero después de soplar.', falsas: ['B', 'G4', 'D'] },
    variantes: [
      { n: 'Bien: soplas y luego lo pides', ok: true, cola: 4,
        fichas: [ficha('A:segunda', 'A:pide', '0,41 mg/l', ['Segunda prueba'], 'ojo'), ficha('A:paga', 35.6, ...CONTRASTE, { en: [29, 7.4], alto: 2.3 }), ficha(36.4, null, ...CONTRASTE, { en: [32, 9.4], alto: 2.1 })],
        actuan: [{ id: 'P', ...DE_PIE, guion: [QP(1.6, 20.6), { haz: 'sopla', t: 3, dur: 3.4, a: BOCA2, alto: 1.5, ...PLANO }, { haz: 'habla', t: 11, dur: 4, a: HP, alto: 1.4, ...PLANO }, { haz: 'anda', t: 21, a: [[16.4, 9.2], [28, 9.3], [31.8, 9.2]], vel: 5.2 }, { haz: 'abre', puerta: 'tder', ...PG3 }, { haz: 'sube', puerta: 'tder', ...PG3 }, { haz: 'cierra', puerta: 'tder', ...PG3 }] },
          HS([{ haz: 'acerca', t: 2.2, a: BOCA2, alto: 1.5, que: 'etilometro', dur: 4.8 }, { haz: 'escribe', t: 11.6, dur: 6 }, { haz: 'anda', t: 22.4, a: [[14, 9.1], [27, 9.4], [30, 9.6]], vel: 5 }], { lleva: { que: 'etilometro', hasta: 11 }, lectura: [[6.4, 0, '0,41']] }), M()],
        actores: [YA([at(2.6, 'sopla'), at(6.8, 'segunda'), at(11, 'pide'), at(15.6, 'apunta'), at(21, 'lleva'), at(30, 'paga'), at(48, 'acaba')], FUERA), ...PASAN, ...PAT({ G3: { v: 0, vel: 0, atento: false, plan: [quieto({ t: 43 }), luz('izq', { t: 44 }, 'avisa'), quieto({ tras: 'G3:avisa', mas: 2 }), { haz: 'vel', v: 30 }, { haz: 'carril', a: 1, cede: false, avisa: 0, dur: 3 }] } })],
        textos: { inicio: 'Primera prueba: 0,42. Ya han pasado los 10 minutos.', 'A:sopla': 'Primero soplas la segunda.', 'A:segunda': '0,41. No estás de acuerdo.', 'A:pide': '«Quiero un análisis de sangre.» Es tu derecho.', 'A:apunta': 'El agente lo apunta, junto con lo que quieras alegar.', 'A:lleva': 'Te llevan al centro sanitario más cercano.', 'A:paga': 'Antes dejas pagado el importe.', fin: 'La sangre sirve para contrastar el resultado, no para sustituir al soplido.' } },
      { n: 'Mal: «yo no soplo, sangre o nada»', ok: false, res: 'Cuenta como negarse', cola: 5,
        fichas: [ficha('A:niega', null, 'Primero, soplar', ['La sangre es para contrastar', '!No soplar es negarse a la prueba'], 'mal')],
        actuan: [{ id: 'P', ...DE_PIE, guion: [QP(1.6, 24), { haz: 'pose', que: 'brazos', t: 3, dur: 18, ...PLANO }] },
          HS([{ haz: 'acerca', t: 2.2, a: BOCA2, alto: 1.42, que: 'etilometro', dur: 4.8 }, { haz: 'habla', t: 8.4, dur: 4, a: [12.8, 9.1], alto: 1.5 }, { haz: 'escribe', t: 14.4, dur: 7 }], { lleva: { que: 'etilometro', hasta: 14 } }), M()],
        actores: [YA([at(2.8, 'no'), at(8.4, 'explica'), at(14, 'niega'), at(20, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Primera prueba: 0,42. Ya han pasado los 10 minutos.', 'A:no': '«Yo no soplo más. A mí, sangre o nada.»', 'A:explica': 'El agente te explica que la segunda prueba también es obligatoria.', 'A:niega': 'Sigues sin soplar. Eso ya es negarse.', fin: 'Negarse puede ser delito. Sopla primero y pide la sangre después: ahí nadie te la puede quitar.' } },
    ] },
  { id: 'PO-06', ...g, ...NOCHE, corto: 'Negarse a soplar', titulo: '¿Y si no soplas?', dur: 40, via: CALLE, vial: CONOS, mesa: MESA,
    norma: 'RGC arts. 21 (obligación) y 25.2 (inmovilización); LTSV arts. 14.2, 77.d y 80.2.a; Código Penal art. 383', fuente: 'Norma',
    mirada: { t: 2, pista: 'El agente acerca algo a tu ventanilla', donde: { u: 7.9, der: 3.85 }, conflicto: 'Es el etilómetro. En un control preventivo, quien conduce tiene que hacerse la prueba.', falsas: ['B', 'G3', 'D'] },
    variantes: [
      { n: 'Bien: soplas y sigues', ok: true, cola: 4,
        fichas: [ficha('A:cero', 'A:sigue', '0,00 mg/l', ['+Buen viaje'], 'bien', FV)],
        actuan: [TU({ ventana: 1, guion: [QV(1.6, 12.4), { haz: 'sopla', t: 4, dur: 3.4, ...VENT }] }), HV([{ haz: 'acerca', t: 3.2, a: BOCA, alto: 1.14, que: 'etilometro', dur: 4.8 }, { haz: 'siga', t: 12.6, dur: 2.4, lado: 1, cam: false }], { lleva: { que: 'etilometro' }, lectura: [[7.4, 0, '0,00']] })],
        actores: [YA([at(3, 'sopla'), at(7.6, 'cero'), ...SALE({ t: 12.6 })], { faros: ['posicion', ['A:sigue', 'cruce']] }), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de alcoholemia. No has hecho nada raro: es preventivo.', 'A:sopla': 'Te toca y soplas. Son unos segundos.', 'A:cero': 'Cero. Ya está.', 'A:sigue': 'Buen viaje.', fin: 'Pueden pedírtelo aunque conduzcas bien. Con cero no hay nada que pensar.' } },
      { n: 'Mal: «no soplo y me ahorro la multa»', ok: false, res: 'De multa a delito', cola: 6,
        fichas: [ficha('A:delito', null, 'Negarse es delito', ['Código Penal, art. 383', '!Prisión: 6 meses a 1 año', '!Sin conducir: más de 1 y hasta 4 años'], 'mal', { ...FV, grande: 1.15 })],
        actuan: [TU({ ventana: 1, guion: [QV(1.6, 30), { haz: 'pose', que: 'brazos', t: 4, dur: 18, ...VENT }] }), HV([{ haz: 'acerca', t: 3.2, a: BOCA, alto: 1.14, que: 'etilometro', dur: 4.2 }, { haz: 'habla', t: 8.2, a: BOCA, dur: 4.4 }, { haz: 'escribe', t: 14, dur: 8 }], { lleva: { que: 'etilometro', hasta: 13.6 } })],
        actores: [YA([at(3.4, 'no'), at(8.2, 'avisa'), at(14, 'delito'), at(20, 'queda'), at(25, 'acaba')]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de alcoholemia. No has hecho nada raro: es preventivo.', 'A:no': '«No soplo, y así me ahorro la multa.»', 'A:avisa': 'El agente te explica qué pasa si te niegas. No hay truco: es peor.', 'A:delito': 'Negarse no evita nada: es un delito por sí solo.', 'A:queda': 'Además, el coche se puede quedar inmovilizado.', fin: 'Aunque no hubieras bebido, negarte ya es delito. Soplar siempre sale mejor.' } },
    ] },
  { id: 'PO-07', ...g, ...NOCHE, corto: 'Multa o delito', titulo: 'Qué cambia según la cifra', dur: 44, via: CALLE, vial: CONOS, mesa: MESA,
    norma: 'RGC arts. 20 y 25.1; LTSV arts. 77.c, 80.1, 80.2.a y anexo II; Código Penal art. 379.2', fuente: 'Norma',
    mirada: { t: 2.2, pista: 'Segunda prueba, junto a la mesa', donde: { u: 11.8, der: 9.15 }, conflicto: 'La cifra decide: hasta 0,25 no hay sanción en general; por encima, multa; a partir de más de 0,60, delito.', falsas: ['B', 'G4', 'D'] },
    variantes: [
      { n: 'Bien: 0,00, porque no has bebido', ok: true, cola: 4,
        fichas: [ESCALA(0, '0,00 mg/l', ['+Sin sanción'], 'bien', { hasta: 'A:vuelves' })],
        actuan: [{ id: 'P', ...DE_PIE, guion: [QP(1.6, 13.2), { haz: 'sopla', t: 3, dur: 3.4, a: BOCA2, alto: 1.5, ...PLANO }, ...VUELVE(13.6)] }, HS([{ haz: 'acerca', t: 2.2, a: BOCA2, alto: 1.5, que: 'etilometro', dur: 4.8 }], { lleva: { que: 'etilometro' }, lectura: [[6.4, 0, '0,00']] }), M()],
        actores: [YA([at(2.6, 'sopla'), at(6.8, 'cifra'), at(13.4, 'vuelves'), at(29.6, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Te han pedido bajar para soplar en el aparato de precisión.', 'A:sopla': 'Hoy conducías tú y no has bebido.', 'A:cifra': 'Cero. Fíjate en la escala: es lo que cambia según la cifra.', 'A:vuelves': 'Vuelves al coche y a casa.', fin: 'Por debajo de 0,25 no hay multa en general, pero el alcohol ya se nota. Lo único seguro es cero.' } },
      { n: 'Mal: 0,38, «dos copas y ya»', ok: false, res: 'Multa y 4 puntos', cola: 6,
        fichas: [ESCALA(0.38, '0,38 mg/l: multa', ['!500 € y 4 puntos', 'Por encima de 0,50: 1.000 € y 6 puntos'], 'ojo')],
        actuan: [{ id: 'P', ...DE_PIE, guion: [QP(1.6, 25), { haz: 'sopla', t: 3, dur: 3.4, a: BOCA2, alto: 1.5, ...PLANO }, { haz: 'habla', t: 13, dur: 3, a: HP, alto: 1.4, ...PLANO }] }, HS([{ haz: 'acerca', t: 2.2, a: BOCA2, alto: 1.5, que: 'etilometro', dur: 4.8 }, { haz: 'escribe', t: 13, dur: 8 }], { lleva: { que: 'etilometro', hasta: 12.6 }, lectura: [[6.4, 0, '0,38']] }), M()],
        actores: [YA([at(2.6, 'sopla'), at(6.8, 'cifra'), at(13.4, 'queda'), at(20, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Te han pedido bajar para soplar en el aparato de precisión.', 'A:sopla': '«Han sido dos copas, y hace un rato.»', 'A:cifra': '0,38. Entre 0,25 y 0,50: 500 euros y 4 puntos.', 'A:queda': 'El coche se queda ahí, salvo que se lo lleve otra persona que pueda conducir.', fin: 'Los dos primeros años de permiso, y si conduces como profesional, el límite baja a 0,15.' } },
      { n: 'Mal: 0,72, «yo controlo»', ok: false, res: 'Delito', cola: 6,
        fichas: [ESCALA(0.72, '0,72 mg/l: delito', ['!Más de 0,60: Código Penal, art. 379.2', 'Con menos, también si conduces afectado'], 'mal')],
        actuan: [{ id: 'P', ...DE_PIE, guion: [QP(1.6, 25), { haz: 'sopla', t: 3, dur: 3.4, a: BOCA2, alto: 1.5, ...PLANO }, { haz: 'habla', t: 13, dur: 3, a: HP, alto: 1.4, ...PLANO }] }, HS([{ haz: 'acerca', t: 2.2, a: BOCA2, alto: 1.5, que: 'etilometro', dur: 4.8 }, { haz: 'escribe', t: 13, dur: 8 }], { lleva: { que: 'etilometro', hasta: 12.6 }, lectura: [[6.4, 0, '0,72']] }), M()],
        actores: [YA([at(2.6, 'sopla'), at(6.8, 'cifra'), at(13.4, 'queda'), at(20, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Te han pedido bajar para soplar en el aparato de precisión.', 'A:sopla': '«Yo controlo.»', 'A:cifra': '0,72. Con más de 0,60 ya no es una multa: es delito.', 'A:queda': 'El coche se queda ahí y el asunto va al juzgado.', fin: 'Y el 0,60 no es una frontera segura: con menos también es delito si se demuestra que conducías afectado.' } },
    ] },
  { id: 'PO-08', ...g, ...NOCHE, corto: 'Prueba de saliva', titulo: 'Control de drogas: la prueba de saliva', dur: 46, via: CALLE, vial: CONOS, mesa: MESA,
    norma: 'LTSV arts. 14.1 (basta la presencia; excepción con receta), 14.3 y 14.5, 77.c, 80.2.a y anexo II; LECrim art. 796.1.7.ª', fuente: 'Norma',
    mirada: { t: 2, pista: 'El agente trae un bastoncillo', donde: { u: 7.9, der: 3.85 }, conflicto: 'Es la prueba de drogas. Como la de alcohol, es obligatoria para quien conduce.', falsas: ['B', 'G3', 'D'] },
    variantes: [
      { n: 'Bien: dices lo que tomas y la pasas', ok: true, cola: 4,
        fichas: [ficha('A:negativa', 'A:sigue', 'Prueba de saliva', ['+Negativa'], 'bien', FV)],
        actuan: [TU({ ventana: 1, guion: [QV(1.2, 5.8), queda(BOCAP)(6.4, 12), QV(12.6, 21), { haz: 'habla', t: 2, a: VENP, dur: 3, ...VENT }, { haz: 'saliva', t: 7, dur: 5, ...BOCAP }, { haz: 'entrega', a: BOCA, alto: 1.1, que: 'hisopo', dur: 1.8, ...VENT }] }), HV([{ haz: 'habla', t: 1, a: BOCA, dur: 1.2 }, { haz: 'recibe', t: 12, a: BOCA, alto: 1.12, que: 'hisopo', dur: 1.8 }, { haz: 'ensena', que: 'muestra', t: 14, a: { de: 'A', p: [0.2, -1.1] }, alto: 1.2, dur: 4 }, { haz: 'siga', t: 21.4, dur: 2.4, lado: 1, cam: false }])],
        actores: [YA([at(2, 'dice'), at(7, 'pasa'), at(12.6, 'espera'), at(16.6, 'negativa'), ...SALE({ t: 21.4 })], { faros: ['posicion', ['A:sigue', 'cruce']] }), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de drogas. Te toca la prueba de saliva.', 'A:dice': 'Tomas una medicina con receta. Lo dices antes de empezar.', 'A:pasa': 'Te pasas el bastoncillo por la boca unos segundos.', 'A:espera': 'El resultado tarda unos minutos. Esperas dentro.', 'A:negativa': 'Negativa.', 'A:sigue': 'Sigues tu camino.', fin: 'Si tomas algo con receta, pregunta a tu médico si puedes conducir y lleva la receta contigo.' } },
      { n: 'Mal: «fue hace tres días»', ok: false, res: '1.000 € y 6 puntos', cola: 6,
        fichas: [ficha('A:positiva', 'A:lab', '1. Prueba rápida', ['!Positiva'], 'ojo', FV), ficha('A:lab', null, '2. Muestra al laboratorio', ['Es la que confirma', '!Si da positivo: 1.000 € y 6 puntos'], 'mal', FV)],
        actuan: [TU({ ventana: 1, guion: [QV(1.2, 5.8), queda(BOCAP)(6.4, 12), QV(12.6, 22), queda(BOCAP)(22.8, 27.4), QV(28, 34), { haz: 'saliva', t: 7, dur: 5, ...BOCAP }, { haz: 'entrega', a: BOCA, alto: 1.1, que: 'hisopo', dur: 1.8, ...VENT }, { haz: 'saliva', t: 23, dur: 4.4, ...BOCAP }, { haz: 'entrega', a: BOCA, alto: 1.1, que: 'hisopo', dur: 1.8, ...VENT }] }), HV([{ haz: 'habla', t: 1, a: BOCA, dur: 2 }, { haz: 'recibe', t: 12, a: BOCA, alto: 1.12, que: 'hisopo', dur: 1.8 }, { haz: 'ensena', que: 'muestra', t: 14, a: { de: 'A', p: [0.2, -1.1] }, alto: 1.2, dur: 4 }, { haz: 'recibe', t: 27.4, a: BOCA, alto: 1.12, que: 'hisopo', dur: 1.8 }, { haz: 'ensena', que: 'muestra', a: { de: 'A', p: [0.2, -1.1] }, alto: 1.2, dur: 5 }])],
        actores: [YA([at(2, 'dice'), at(7, 'pasa'), at(12.6, 'espera'), at(16.6, 'positiva'), at(22.4, 'lab'), at(29, 'acaba')]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de drogas. Te toca la prueba de saliva.', 'A:dice': '«Fumé hace tres días. Eso ya no cuenta.»', 'A:pasa': 'Te pasas el bastoncillo por la boca unos segundos.', 'A:espera': 'El resultado tarda unos minutos. Esperas dentro.', 'A:positiva': 'Positiva. Sí que cuenta: basta con que quede droga en el cuerpo.', 'A:lab': 'Te toman otra muestra, que va al laboratorio.', fin: 'La ley no pide que vayas afectado: con la presencia ya hay sanción. Con el alcohol hay un límite; con las drogas, no.' } },
    ] },
  { id: 'PO-09', ...g, lado: 'T', corto: 'El perro marca el coche', titulo: 'Un perro da la vuelta a tu coche', dur: 40, via: CALLE, vial: CONOS,
    norma: 'RGC art. 141.1 (órdenes de los agentes); LO 4/2015 arts. 17.2 y 18.1 (registros y deber de colaborar)', fuente: 'Norma y consejo',
    mirada: { t: 3, pista: 'Alguien da la vuelta a tu coche', donde: { u: 12.2, der: 6.4 }, conflicto: 'Es un perro de la policía con su guía. Está trabajando: ni se le llama ni se le toca.', falsas: ['B', 'G3', 'G4'] },
    variantes: [
      { n: 'Bien: esperas donde te dicen', ok: true, cola: 4, perro: PERRO(),
        actuan: [{ id: 'P', ...FUERA_COCHE, guion: [{ haz: 'mira', t: 5, a: { de: 'A', p: [-2.4, 0] }, dur: 9, cam: false }] }, HF([]), GUIA()],
        actores: [YA_DIA([at(3, 'rodea'), at(9.4, 'huele'), at(15.6, 'marca'), at(21, 'abren'), at(26, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Te han pedido que bajes y esperes en la acera.', 'A:rodea': 'Un agente pasa con el perro alrededor del coche.', 'A:huele': 'Tú no te acercas ni lo llamas: está trabajando.', 'A:marca': 'Se sienta junto al maletero. Es su manera de avisar de un olor.', 'A:abren': 'Que marque no prueba nada: ahora mirarán. Si hay algo tuyo delicado dentro, lo dices.', fin: 'Esperar donde te dicen es lo más rápido. Si quieres, puedes preguntar qué buscan.' } },
      { n: 'Mal: vas a acariciarlo', ok: false, res: 'Paran la búsqueda', cola: 4, perro: PERRO(true),
        actuan: [{ id: 'P', ...FUERA_COCHE, guion: [{ haz: 'anda', t: 7.4, a: [[9.4, 8.2], [6.6, 7.9]], cam: false }, { haz: 'agacha', dur: 2.6, a: [5.4, 7.0], cam: false }, { haz: 'espera', dur: 2 }, { haz: 'anda', a: [[9.4, 8.4], [11.2, 9.0]], cam: false }] }, HF([{ haz: 'alto', t: 10, dur: 4.6, cam: false }]), GUIA(true)],
        actores: [YA_DIA([at(3, 'rodea'), at(7.6, 'huele'), at(12, 'paran'), at(17, 'vuelves'), at(21, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Te han pedido que bajes y esperes en la acera.', 'A:rodea': 'Un agente pasa con el perro alrededor del coche.', 'A:huele': '«¡Qué bonito!» Vas a acariciarlo.', 'A:paran': 'El perro se distrae y el agente te da el alto. Hay que empezar otra vez.', 'A:vuelves': 'Vuelves a la acera.', fin: 'Tampoco te acerques a sujetar la mochila o a cerrar el coche. Desde fuera parece que quieres quitar algo de en medio.' } },
    ] },
  { id: 'PO-10', ...g, lado: 'T', corto: 'Abra el maletero', titulo: '«¿Me abre el maletero?»', dur: 46, via: CALLE, vial: CONOS, maletero: { de: 'A', que: 'bolsa', color: 0x2f7d4a, x: -1.72, z: 0.18 },
    norma: 'LO 4/2015 arts. 17.2 (controles), 18.1 (cuándo se registra y deber de colaborar), 19.2 (acta) y 36.6 (desobediencia)', fuente: 'Norma',
    mirada: { t: 2.2, pista: 'El agente señala la parte de atrás', donde: { u: 3.6, der: 7.4 }, conflicto: 'Te pide que abras el maletero. Puedes preguntar el motivo, con calma.', falsas: ['B', 'G3', 'G4'] },
    variantes: [
      { n: 'Bien: abres tú y te apartas', ok: true, cola: 4,
        actuan: [{ id: 'P', ...DETRAS, guion: [queda(PMAL)(1.4, 32), { haz: 'habla', t: 5.4, dur: 2.4, a: [4.0, 7.2], ...PMAL }, { haz: 'abre', puerta: 'porton', de: 'A', t: 10, ...PMAL }, { haz: 'anda', a: [[4.2, 6.6], [4.4, 8.0]], ...PMAL }, { haz: 'gira', hacia: { de: 'A', p: [-2, 0] } }, { haz: 'cierra', puerta: 'porton', de: 'A', t: 26.4, ...PMAL }] },
          agente('H', [3.6, 7.4], { planos: false, hacia: { de: 'A', p: [-2.6, 1.8] }, guion: [{ haz: 'senala', t: 1.6, a: { de: 'A', p: [-2, 0] }, alto: 1, dur: 2.6 }, { haz: 'anda', t: 17, a: [[3.1, 6.6], { de: 'A', p: [-2.95, 0.1] }] }, { haz: 'gira', hacia: { de: 'A', p: [-1.7, 0.1] } }, { haz: 'agacha', a: { de: 'A', p: [-1.8, 0.15] }, dur: 4 }, { haz: 'anda', a: [[3.0, 4.4], [3.4, 3.9]] }, { haz: 'gira', hacia: { de: 'A', p: [-2, 0] } }] })],
        actores: [YA_DIA([at(1.4, 'pide'), at(5.4, 'pregunta'), at(10, 'abre'), at(17, 'mira'), at(23.6, 'nada'), at(28.4, 'cierra'), at(32, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Estás fuera del coche, con un agente.', 'A:pide': '«¿Me abre el maletero, por favor?»', 'A:pregunta': 'Preguntas el motivo con calma. Puedes hacerlo.', 'A:abre': 'Lo abres tú, para que se vea lo que haces, y te apartas.', 'A:mira': 'Mira él. No metas las manos ni quites cosas de delante.', 'A:nada': 'La compra. Nada más.', 'A:cierra': 'Te dice que ya está y cierras.', fin: 'La ley permite registrar vehículos en ciertos controles, o si hay indicios de armas u objetos peligrosos. Si se llevan algo, se hace un acta.' } },
      { n: 'Mal: abres y cierras de golpe', ok: false, res: 'Lo que era un minuto se alarga', cola: 4,
        actuan: [{ id: 'P', ...DETRAS, guion: [queda(PMAL)(1.4, 32), { haz: 'habla', t: 5.4, dur: 2.4, a: [4.0, 7.2], ...PMAL }, { haz: 'abre', puerta: 'porton', de: 'A', t: 10, ...PMAL }, { haz: 'cierra', puerta: 'porton', de: 'A', t: 14, seco: true, ...PMAL }, { haz: 'pose', que: 'brazos', dur: 12, ...PMAL }] },
          agente('H', [3.6, 7.4], { planos: false, hacia: { de: 'A', p: [-2.6, 1.8] }, guion: [{ haz: 'senala', t: 1.6, a: { de: 'A', p: [-2, 0] }, alto: 1, dur: 2.6 }, { haz: 'alto', t: 15, dur: 3 }, { haz: 'habla', t: 20, a: [4.2, 5.6], dur: 4 }] })],
        actores: [YA_DIA([at(1.4, 'pide'), at(5.4, 'pregunta'), at(10, 'abre'), at(14.6, 'cierra'), at(20, 'explica'), at(25, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Estás fuera del coche, con un agente.', 'A:pide': '«¿Me abre el maletero, por favor?»', 'A:pregunta': '«¡Usted no puede mirar mi coche!»', 'A:abre': 'Lo abres de mala gana…', 'A:cierra': '…y lo cierras de golpe antes de que mire. Ahora sí que hay motivo para insistir.', 'A:explica': 'Te explica que hay deber de colaborar.', fin: 'Desobedecer o resistirse puede ser una infracción grave. Si no estás de acuerdo, colabora y reclama después.' } },
    ] },
  { id: 'PO-11', ...g, corto: 'El cacheo', titulo: 'El agente dice que te tiene que cachear', dur: 42, via: CALLE, vial: CONOS,
    norma: 'LO 4/2015 art. 20 (indicios, mismo sexo, sitio reservado y constancia por escrito) y art. 16.1', fuente: 'Norma',
    mirada: { t: 2.6, pista: 'El agente te explica algo antes de acercarse', donde: { u: 11.8, der: 9.15 }, conflicto: 'Quiere cachearte y te dice por qué. Hacen falta indicios: no se hace por hacer.', falsas: ['B', 'G3', 'G4'] },
    variantes: [
      { n: 'Bien: manos a la vista y sin prisa', ok: true, cola: 4,
        fichas: [ficha('A:palpa', null, 'Qué dice la ley', ['Con indicios, no al azar', 'Agente de tu mismo sexo', 'Solo por fuera: por encima de la ropa'], 'info', { en: [11.6, 8.8], alto: 1.95 })],
        actuan: [{ id: 'P', ...DE_PIE, guion: [QP(1.4, 28), { haz: 'pose', que: 'visibles', t: 2, dur: 5.4 }, { haz: 'gira', t: 8, hacia: 0 }, { haz: 'pose', que: 'cruz', dur: 11 }, { haz: 'gira', hacia: 180 }, { haz: 'habla', a: HP, alto: 1.4, dur: 2.4 }] },
          HS([{ haz: 'habla', t: 1.6, a: [12.8, 9.1], alto: 1.5, dur: 4.6 }, { haz: 'anda', t: 10.4, a: [[12.35, 9.15]], vel: 3 }, { haz: 'cachea', a: [12.9, 9.15], dur: 7 }, { haz: 'gira', hacia: 180 }, { haz: 'anda', a: [[11.7, 9.15]], vel: 3 }, { haz: 'gira', hacia: 0 }])],
        actores: [YA_DIA([at(1.6, 'explica'), at(7.6, 'gira'), at(12.4, 'palpa'), at(20.4, 'listo'), at(25, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Buscan un objeto peligroso y tu descripción encaja.', 'A:explica': 'Te dice qué va a hacer y por qué. Dejas las manos a la vista.', 'A:gira': 'Te das la vuelta cuando te lo pide.', 'A:palpa': 'Palpa por fuera de la ropa. Lo hace un agente de tu mismo sexo.', 'A:listo': 'Nada. Ya está.', fin: 'Si hubiera que levantar ropa, se hace en un sitio reservado y queda por escrito. Solo un riesgo grave e inmediato permite saltarse que sea de tu sexo.' } },
      { n: 'Mal: metes la mano en el bolsillo', ok: false, res: 'El agente se protege', cola: 4,
        actuan: [{ id: 'P', ...DE_PIE, guion: [QP(1.4, 24), { haz: 'pose', que: 'visibles', t: 2, dur: 4 }, { haz: 'pose', que: 'bolsillo', t: 7, dur: 5 }, { haz: 'pose', que: 'alto', t: 13, dur: 9 }] },
          HS([{ haz: 'habla', t: 1.6, a: [12.8, 9.1], alto: 1.5, dur: 4.6 }, { haz: 'alto', t: 8, dur: 6 }], {}), M({ guion: [{ haz: 'anda', t: 8.4, a: [[13, 10.9], [12.3, 10.4]], vel: 5 }, { haz: 'gira', hacia: [12.9, 9.15] }] })],
        actores: [YA_DIA([at(1.6, 'explica'), at(7.2, 'mete'), at(12.6, 'manos'), at(18, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Buscan un objeto peligroso y tu descripción encaja.', 'A:explica': 'Te dice qué va a hacer y por qué.', 'A:mete': 'Metes la mano en el bolsillo de repente. «Es solo el móvil…»', 'A:manos': 'Él no lo sabe. Se aparta, te pide las manos y se acerca un compañero.', fin: 'Si llevas algo en los bolsillos, dilo sin tocarlo. Primero se avisa y luego se mueve la mano.' } },
    ] },
  { id: 'PO-12', ...g, corto: 'Identificarse, también el de atrás', titulo: 'Al pasajero también le piden el documento', dur: 40, via: CALLE, vial: CONOS,
    norma: 'LO 4/2015 arts. 9.2 (enseñar el DNI), 16.1 y 16.2 (cuándo te identifican y hasta seis horas) y 36.6 (negarse o dar datos falsos)', fuente: 'Norma',
    mirada: { t: 2.6, pista: 'El agente no mira solo a quien conduce', donde: { u: 11.35, der: 9.2 }, conflicto: 'Al pasajero también pueden pedirle que se identifique, si hay motivo.', falsas: ['B', 'G3', 'G4'] },
    variantes: [
      { n: 'Bien: enseña el documento', ok: true, cola: 4,
        actuan: [{ id: 'P', ...DE_PIE, en: [13.45, 9.15], guion: [QP(1.4, 24), { haz: 'entrega', t: 3.4, a: [12.95, 9.12], alto: 1.15, que: 'tarjeta', dur: 2.2 }] }, PASAJERO([{ haz: 'habla', t: 7, a: [12.4, 9.15], alto: 1.5, dur: 2.6 }, { haz: 'entrega', t: 12, a: [11.85, 9.18], alto: 1.15, que: 'tarjeta', dur: 2.2 }]),
          H2([{ haz: 'recibe', t: 3.4, a: [12.95, 9.12], alto: 1.15, que: 'tarjeta', dur: 2.2 }, { haz: 'gira', t: 8.4, hacia: [11.35, 9.2] }, { haz: 'habla', t: 9.6, a: [11.4, 9.2], alto: 1.5, dur: 2.2 }, { haz: 'recibe', t: 12, a: [11.85, 9.18], alto: 1.15, que: 'tarjeta', dur: 2.2 }, { haz: 'escribe', dur: 5 }])],
        actores: [YA_DIA([at(3, 'tu'), at(7, 'pregunta'), at(12, 'da'), at(17, 'motivo'), at(22, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de seguridad. Habéis bajado los dos.', 'A:tu': 'Tú enseñas el tuyo.', 'A:pregunta': 'Le toca a tu amigo, que iba detrás: «¿Y yo por qué?» Puede preguntarlo.', 'A:da': 'El agente le explica el motivo y él enseña el documento.', 'A:motivo': 'Toma nota y lo devuelve.', fin: 'No vale para cualquier cosa: tiene que haber indicios de una infracción o servir para evitar un delito.' } },
      { n: 'Mal: da un nombre falso', ok: false, res: 'Infracción grave', cola: 5,
        fichas: [ficha('A:falso', null, 'Datos falsos', ['!Infracción grave (LO 4/2015, art. 36.6)', 'Sin identificar: comisaría, 6 h como mucho'], 'mal', { en: [12.5, 9], alto: 1.95 })],
        actuan: [{ id: 'P', ...DE_PIE, en: [13.45, 9.15], guion: [QP(1.4, 26), { haz: 'entrega', t: 3.4, a: [12.95, 9.12], alto: 1.15, que: 'tarjeta', dur: 2.2 }] }, PASAJERO([{ haz: 'habla', t: 7, a: [12.4, 9.15], alto: 1.5, dur: 4 }, { haz: 'pose', que: 'bolsillo', t: 12, dur: 10 }]),
          H2([{ haz: 'recibe', t: 3.4, a: [12.95, 9.12], alto: 1.15, que: 'tarjeta', dur: 2.2 }, { haz: 'gira', t: 6.4, hacia: [11.35, 9.2] }, { haz: 'escribe', t: 7.8, dur: 4.4 }, { haz: 'telefono', t: 12.4, dur: 5 }, { haz: 'gira', hacia: [11.35, 9.2] }, { haz: 'habla', t: 18.6, a: [11.4, 9.2], alto: 1.5, dur: 4 }])],
        actores: [YA_DIA([at(3, 'tu'), at(7, 'inventa'), at(12.4, 'comprueba'), at(18.6, 'falso'), at(24, 'acaba')], FUERA), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Control de seguridad. Habéis bajado los dos.', 'A:tu': 'Tú enseñas el tuyo.', 'A:inventa': 'Tu amigo dice que no lleva el DNI y da el nombre de su primo.', 'A:comprueba': 'El agente llama para comprobarlo.', 'A:falso': 'Los datos no cuadran.', fin: 'No llevarlo encima tiene arreglo: dices tu nombre de verdad y lo comprueban. Inventárselo es lo que lo complica.' } },
    ] },
  { id: 'PO-13', ...g, lado: 'T', corto: 'Detienen al de delante', titulo: 'Delante de ti detienen a un conductor', dur: 44, via: CALLE, vial: CONOS,
    norma: 'RGC art. 141.1 (órdenes de los agentes); LO 4/2015 art. 36.6; LECrim art. 520.2 (derechos de la persona detenida)', fuente: 'Norma',
    mirada: { t: 3, pista: 'Algo pasa unos metros por delante', donde: { u: 15.6, der: 9.3 }, conflicto: 'Se llevan detenido al conductor de delante. No es cosa tuya: espera dentro a que te digan.', falsas: ['D', 'G4', 'C'] },
    variantes: [
      { n: 'Bien: te quedas dentro y esperas', ok: true, cola: 4,
        fichas: [ficha('A:derechos', 17.6, ...DERECHOS, { en: [26.2, 9.2], alto: 2.0 }), ficha(18.4, 'A:sigue', ...DERECHOS, { en: [32, 9.4], alto: 2.1 })],
        actuan: [...DETENCION(true), agente('M', [13, 3.9], { hacia: 180, planos: false, modelo: 'adulto5', guion: [{ haz: 'alto', t: 2, dur: 4 }, { haz: 'siga', t: 25, dur: 4, lado: 1 }] })],
        actores: [YA_DIA([at(3, 'ves'), at(8, 'quieto'), at(14, 'derechos'), ...SALE({ t: 25 })], { u: 0 }), PARADO_DELANTE, ...PASAN.slice(1), ...PATRULLAS],
        textos: { inicio: 'Esperas turno en el control. Un agente te ha pedido que no te muevas.', 'A:ves': 'Delante detienen a un conductor y lo acompañan al coche patrulla.', 'A:quieto': 'Tú, dentro, con las manos quietas y sin tocar el claxon.', 'A:derechos': 'Que lo detengan no quiere decir que sea culpable. Y tiene derechos.', 'A:sigue': 'El agente te da paso. Ahora sí.', fin: 'No arranques porque veas hueco: sales cuando te lo dicen.' } },
      { n: 'Mal: sales a grabar de cerca', ok: false, res: 'Te mandan de vuelta al coche', cola: 4,
        actuan: [...DETENCION(false), TU({ guion: [{ haz: 'abre', puerta: 'cond', t: 3.4 }, { haz: 'baja', puerta: 'cond', dur: 2.4 }, { haz: 'cierra', puerta: 'cond' }, { haz: 'graba', a: [12, 8], dur: 9, cam: [-2.6, 1.9, -3.6], ve: [2.6, 1, -0.6] }, { haz: 'anda', junto: true, a: [{ de: 'A', p: [2.4, -1.3] }, [5.8, 4.1]], vel: 3.6, cam: [-2.6, 1.9, -3.6], ve: [2.6, 1, -0.6], de: 'A' }, { haz: 'espera', dur: 1 }, { haz: 'sube', puerta: 'cond', de: 'A' }, { haz: 'cierra', puerta: 'cond', de: 'A' }] }), agente('M', [13, 3.9], { hacia: 180, planos: false, modelo: 'adulto5', guion: [{ haz: 'alto', t: 1, dur: 1.6 }, { haz: 'anda', t: 11, a: [[8.2, 4.0]] }, { haz: 'alto', dur: 5 }] })],
        actores: [YA_DIA([at(3, 'ves'), at(9, 'graba'), at(14.6, 'alto'), at(19.6, 'vuelves'), at(27, 'acaba')], { u: 0 }), PARADO_DELANTE, ...PASAN.slice(1), ...PATRULLAS],
        textos: { inicio: 'Esperas turno en el control. Un agente te ha pedido que no te muevas.', 'A:ves': 'Delante detienen a un conductor. Abres la puerta.', 'A:graba': 'Sales con el móvil y te vas acercando.', 'A:alto': 'Otro agente deja lo que hacía para pararte.', 'A:vuelves': 'Te manda volver al coche.', fin: 'El problema es bajarte cuando te han dicho que esperes y meterte en medio. Desobedecer a un agente puede ser infracción grave.' } },
    ] },
  { id: 'PO-14', ...g, lado: 'T', corto: 'Camión: papeles y carga', titulo: 'Control a un camión: el documento y la carga', dur: 50, via: APARTA, vial: CONOS_CAMPO,
    norma: 'RD 563/2017 arts. 11 y 12.3 y anexo III (sujeción de la carga); Resolución BOE-A-2026-12784, apartado séptimo (documento de control digital); RGC art. 14.1', fuente: 'Norma',
    mirada: { t: 2.6, pista: 'El agente mira hacia la caja', donde: 'A', conflicto: 'Van a mirar dos cosas: el documento de la mercancía y si la carga va sujeta.', falsas: ['B', 'D', 'G1'] },
    variantes: [
      { n: 'Bien: documento con QR y carga sujeta', ok: true, cola: 4, caja: { de: 'A', abre: 'P.abre', cierra: 'P.cierra' },
        actuan: [CAMIONERO([{ haz: 'ensena', t: 3, a: PAPEL, alto: 1.2, que: 'qr', dur: 4.6, ...PCAM }, ...ABRECAJA, { haz: 'empuja', t: 25, a: { de: 'A', p: [-4.6, 0.3] }, alto: 1.5, dur: 1.4, como: 'cierra', ...PCAJA }]), INSPECTOR([{ haz: 'mira', t: 3.6, a: PAPEL, dur: 3 }, ...MIRACAJA])],
        actores: [CAMION([at(2.4, 'papel'), at(9, 'abre'), at(16, 'mira'), at(25, 'cierra'), at(30, 'acaba')]), ...PASAN_CAMPO, PATRULLA_CAMPO],
        textos: { inicio: 'Llevas mercancía de un cliente. Te paran en un control.', 'A:papel': 'Primero, el documento de control. Vale en el móvil o impreso, con su código QR.', 'A:abre': 'Abres tú la caja.', 'A:mira': 'Palés atados y barras puestas: la carga no se mueve ni frenando ni en las curvas.', 'A:cierra': 'Todo bien. Cierras y sigues.', fin: 'Atar la carga es cosa del viaje entero: se revisa al salir y en cada parada.' } },
      { n: 'Mal: cajas sueltas', ok: false, res: 'No sigues hasta arreglarlo', cola: 5, caja: { de: 'A', abre: 'P.abre', suelta: true },
        fichas: [ficha('A:queda', null, 'Carga sin sujetar', ['Se corrige antes de volver a circular'], 'mal', { en: { de: 'A', p: [-5.2, 0] }, alto: 3.2 })],
        actuan: [CAMIONERO([{ haz: 'ensena', t: 3, a: PAPEL, alto: 1.2, que: 'qr', dur: 4.6, ...PCAM }, ...ABRECAJA]), INSPECTOR([{ haz: 'mira', t: 3.6, a: PAPEL, dur: 3 }, ...MIRACAJA, { haz: 'escribe', dur: 8 }])],
        actores: [CAMION([at(2.4, 'papel'), at(9, 'abre'), at(16, 'mira'), at(23, 'queda'), at(29, 'acaba')]), ...PASAN_CAMPO, PATRULLA_CAMPO],
        textos: { inicio: 'Llevas mercancía de un cliente. Te paran en un control.', 'A:papel': 'El documento de control está bien.', 'A:abre': 'Abres tú la caja.', 'A:mira': 'Palés torcidos y cajas sueltas. En la primera frenada se vienen encima.', 'A:queda': 'El camión se queda ahí hasta que la carga vaya bien sujeta.', fin: 'Una carga suelta empuja, vuelca el camión o acaba en la carretera. Se ata antes de salir, no cuando te paran.' } },
    ] },
  { id: 'PO-15', ...g, lado: 'T', corto: 'El tacógrafo', titulo: 'Control del tacógrafo: hoy y 56 días más', dur: 40, via: APARTA, vial: CONOS_CAMPO,
    norma: 'Reglamento (UE) 165/2014 arts. 27.2, 34.1 y 36 (cambiado por el 2020/1054: 56 días) y LTSV art. 104.1 (inmovilización)', fuente: 'Norma',
    mirada: { t: 2.6, pista: 'El agente pide algo del salpicadero', donde: { u: 3.05, der: 7.75 }, conflicto: 'La tarjeta de conductor: dice cuántas horas has conducido y descansado.', falsas: ['B', 'D', 'G1'] },
    variantes: [
      { n: 'Bien: tu tarjeta y tus registros', ok: true, cola: 4,
        fichas: [ficha('A:registros', null, 'Lo que enseñas', ['Tu tarjeta de conductor', 'Los registros de hoy', 'Y los de los 56 días anteriores'], 'info', FCAM)],
        actuan: [CAMIONERO([QC(2, 24), { haz: 'entrega', t: 4, a: PAPEL, alto: 1.15, que: 'tarjeta', dur: 2.4 }, { haz: 'entrega', t: 10, a: PAPEL, alto: 1.2, que: 'tique', dur: 2.4 }]), INSPECTOR([{ haz: 'recibe', t: 4, a: PAPEL, alto: 1.15, que: 'tarjeta', dur: 2.4 }, { haz: 'recibe', t: 10, a: PAPEL, alto: 1.2, que: 'tique', dur: 2.4 }, { haz: 'ensena', que: 'tique', a: PAPEL2, alto: 1.3, dur: 7 }])],
        actores: [CAMION([at(3.6, 'tarjeta'), at(9.6, 'registros'), at(16, 'bien'), at(21, 'acaba')]), ...PASAN_CAMPO, PATRULLA_CAMPO],
        textos: { inicio: 'Conduces un camión y te paran para mirar las horas.', 'A:tarjeta': 'Das tu tarjeta de conductor. Es personal: una por persona.', 'A:registros': 'Y los registros de hoy y de los 56 días anteriores. Antes eran 28.', 'A:bien': 'Horas y descansos en orden.', fin: 'La tarjeta no se saca hasta acabar la jornada. Lo que haces fuera del camión también se apunta.' } },
      { n: 'Mal: la tarjeta de un compañero', ok: false, res: 'El camión se queda parado', cola: 5,
        fichas: [ficha('A:queda', null, 'Tarjeta de otra persona', ['!Solo puedes usar la tuya'], 'mal', FCAM)],
        actuan: [CAMIONERO([QC(2, 26), { haz: 'entrega', t: 4, a: PAPEL, alto: 1.15, que: 'tarjeta', dur: 2.4 }, { haz: 'pose', que: 'bolsillo', t: 12, dur: 10 }]), INSPECTOR([{ haz: 'recibe', t: 4, a: PAPEL, alto: 1.15, que: 'tarjeta', dur: 2.4 }, { haz: 'ensena', que: 'tarjeta', a: PAPEL2, alto: 1.35, dur: 7 }, { haz: 'escribe', t: 15.4, dur: 9 }])],
        actores: [CAMION([at(3.6, 'tarjeta'), at(9.6, 'compara'), at(15.6, 'queda'), at(21, 'acaba')]), ...PASAN_CAMPO, PATRULLA_CAMPO],
        textos: { inicio: 'Conduces un camión y te paran para mirar las horas.', 'A:tarjeta': 'Das una tarjeta. Es la de un compañero: a ti ya no te quedaban horas.', 'A:compara': 'El agente mira la foto y te mira a ti.', 'A:queda': 'No es la tuya. El camión se puede quedar inmovilizado.', fin: 'El tacógrafo está para que nadie conduzca agotado. Con la tarjeta de otro engañas al control, pero el sueño lo llevas tú.' } },
    ] },
  { id: 'PO-16', ...g, lado: 'T', corto: 'Darse la vuelta al verlo', titulo: 'Ves un control a lo lejos', dur: 25, via: { ...CONV, vmax: 90, vista: 180, arcen: 2.4, linea: [[Infinity, 'continua']], sinBionda: true }, vial: [{ que: 'conos', pts: [[40, 6], [58, 3.6], [100, 3.6]], cada: 4 }, { que: 'cartel', u: 24, s: 1, texto: ['CONTROL', 'DE POLICÍA'], fondo: 'azul' }],
    norma: 'RGC art. 79.1 (dónde no se da la vuelta) y 141.1; LTSV art. 76.j; LO 4/2015 art. 36.6', fuente: 'Norma',
    mirada: { t: 4, pista: 'Azul al fondo de la recta', donde: 'G1', conflicto: 'Un control. Sigues por tu carril, bajas la velocidad y haces lo que te digan.', falsas: ['B', 'D', { u: -40, der: 9 }] },
    variantes: [
      { n: 'Bien: sigues y pasas', ok: true, cola: 4,
        actuan: [agente('G', [64, 4.4], { planos: false, guion: [{ haz: 'siga', lado: -1, tras: 'A:baja', mas: 4, dur: 9 }] })],
        actores: [A({ u: -150, v: 82, vel: 82, atento: false, plan: [marca({ u: -100 }, 've'), marca({ u: -58 }, 'baja'), { haz: 'vel', v: 28 }, marca({ u: 52 }, 'pasa'), { cuando: { u: 104 }, haz: 'vel', v: 70 }, marca({ u: 108 }, 'acaba')] }), ...VIENE, ...CONTROL_LEJOS()],
        textos: { inicio: 'Vas por una convencional con línea continua.', 'A:ve': 'Al fondo hay luces azules y conos.', 'A:baja': 'Sigues por tu carril y levantas el pie con tiempo.', 'A:pasa': 'Te hacen seña de seguir. Medio minuto.', fin: 'Si vas en regla, un control es un momento. Y si te paran, contestas y sigues.' } },
      { n: 'Mal: media vuelta sobre la continua', ok: false, res: 'Salen detrás de ti', cola: 7,
        actuan: [agente('G', [64, 4.4], { guion: [{ haz: 'espera', junto: true, t: 5.4, dur: 5.8, de: 'G1', cam: [-50, 5.2, -9.5], ve: [-68, 0.6, 0.5] }, { haz: 'alto', t: 8, dur: 5, cam: false }, { haz: 'espera', junto: true, t: 12, dur: 11, de: 'A', cam: [10, 3.6, -5.5], ve: [-12, 0.8, -0.5] }] })],
        actores: [A({ u: -150, v: 82, vel: 82, atento: false, plan: [marca({ u: -100 }, 've'), marca({ u: -66 }, 'piensa'), { haz: 'vel', v: 40 }, { cuando: { u: -50 }, haz: 'carril', a: 1, orilla: 2.9, dur: 2.6, avisa: 0, cede: false }, { cuando: { u: -18 }, haz: 'vel', v: 16 }, { cuando: { u: 2 }, haz: 'gira', lado: 'izq', radio: 5, int: false, vuelta: true, largo: 400, suceso: 'vuelta' }] }), coche('D', { u: -262, v: 80, vel: 80, color: GRIS }), coche('B', { sentido: -1, u: 210, v: 70, vel: 70, color: ROJO, modelo: 'megane2' }), ...CONTROL_LEJOS(true)],
        textos: { inicio: 'Vas por una convencional con línea continua.', 'A:ve': 'Al fondo hay luces azules y conos.', 'A:piensa': '«Uf, un control.» Te echas al arcén.', 'A:vuelta': 'Das media vuelta pisando la línea continua.', 'G2:sale': 'Desde el control se ve perfectamente. Una patrulla sale detrás de ti.', fin: 'Donde no se puede adelantar, tampoco se da la vuelta. Y si te han dado el alto y no paras, es bastante peor.' } },
    ] },
  { id: 'PO-17', ...g, corto: 'Motorista en el control', titulo: 'Te paran yendo en moto', dur: 46, via: CALLE, vial: CONOS,
    norma: 'RGC art. 141.1 (órdenes de los agentes); LO 4/2015 art. 16.1 (que se te vea la cara para identificarte)', fuente: 'Norma y consejo',
    mirada: { t: 2.6, pista: 'El agente se coloca a tu lado', donde: { u: 8.35, der: 3.95 }, conflicto: 'Con el casco puesto no te ve la cara. Espera a lo que te pida y no arranques.', falsas: ['B', 'G3', 'G4'] },
    variantes: [
      { n: 'Bien: motor parado y manos quietas', ok: true, cola: 4,
        actuan: [MOTORISTA([QM(1.4, 26), { haz: 'casco', t: 9.6, dur: 3.4 }]), HM([{ haz: 'habla', t: 6, a: [8, 4.9], alto: 1.5, dur: 2.6 }, { haz: 'mira', t: 14, a: [8, 5], dur: 3 }, { haz: 'habla', t: 18.4, a: [8, 4.9], alto: 1.5, dur: 2.6 }])],
        actores: [MOTO([at(2, 'quieto'), at(7, 'pide'), at(13, 'cara'), at(18.4, 'listo'), at(23, 'acaba')]), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Vas en moto y te han mandado parar en el control.', 'A:quieto': 'Motor apagado, un pie en el suelo y las manos en el manillar.', 'A:pide': '«Quítese el casco, por favor.» Te lo quitas cuando te lo pide.', 'A:cara': 'Así puede comprobar que eres el del permiso.', 'A:listo': 'Todo bien. Te lo pones, lo abrochas y sigues.', fin: 'El casco solo se quita con la moto parada y el motor apagado. Y antes de arrancar, abrochado.' } },
      { n: 'Mal: arrancas «para apartarte»', ok: false, res: 'Parece que te vas', cola: 4,
        actuan: [MOTORISTA([QM(1.4, 22)]), HM([{ haz: 'habla', t: 3, a: [8, 4.9], alto: 1.5, dur: 2.2 }, { haz: 'alto', t: 7.6, dur: 5 }])],
        actores: [MOTO([at(2, 'pide'), quieto({ t: 6.4 }), marca({ t: 6.6 }, 'arranca'), { haz: 'vel', v: 9 }, { haz: 'para', u: 14.5, dec: 2.2 }, at(12, 'alto'), at(17, 'acaba')], { motorApagado: undefined }), ...PASAN, ...PATRULLAS],
        textos: { inicio: 'Vas en moto y te han mandado parar en el control.', 'A:pide': '«No se mueva, por favor.» Tienes el motor en marcha.', 'A:arranca': 'Molestas un poco ahí, así que arrancas para apartarte. Sin decir nada.', 'A:alto': 'El agente se aparta de golpe y te da el alto: parecía que te ibas.', fin: 'Si crees que estorbas, dilo y espera a que te digan dónde ponerte.' } },
    ] },
];
