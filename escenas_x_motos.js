// escenas_x_motos.js — «Motos al límite» (MT-01 a MT-19): cómo se cae y qué hace el cuerpo. PENDIENTE DE REVISAR POR UN INSTRUCTOR DE MOTO Y UN PROFESOR DE AUTOESCUELA.
// La caída la calcula caida_moto.js (actor.caida) y la pintan piezas_x_motos.js (cuerpo, chispas, huellas, medidor de agarre y lo que hay en el suelo: esc.motos).
//   esc.motos / variante.motos = { suelo: [{ que: 'junta' | 'zanja' | 'grietas' | 'parche', … }], agarre: false }     agarre: el medidor (sale solo en las que caen por falta de agarre)
//   actor.meneo = [{ en, que: 'sacude' | 'patina' | 'bloquea', dur, amp, lado }]   lo que hace la moto sin llegar a caer (solo dibujo): el manillar, la rueda de atrás
// La TÉCNICA (frenar antes de inclinar, gas suave, no cortar de golpe, sujetar suave el manillar…) es un CONSEJO: no está en ningún artículo. Lo dice la «norma» de cada escena.
// Normas leídas en el Reglamento General de Circulación consolidado (BOE-A-2003-23514, con los cambios del 1/10/2026).
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const motoA = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'moto', color: AZUL, ...x }), B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const g = { grupo: 'x_motos', yo: 'A' }, CONSEJO = 'Consejo de conducción, no una norma. Pendiente de un instructor de moto', T45 = 'RGC art. 45. La técnica es un consejo', T46 = 'RGC arts. 45 y 46.1.g. La técnica es un consejo';
const CURVA = (lado, radio, x) => ({ clase: 'convencional', vmax: 90, vista: 110, encuadre: 26, curva: { u0: -26, u1: 50, radio, lado, clot: 22 }, obstaculos: [{ tipo: 'arbol', u: 12, lado: lado === 'der' ? -1 : 1, fuera: 15 }], sinSenales: ['P-13a', 'P-13b'], senales: [{ tipo: lado === 'der' ? 'P-13a' : 'P-13b', u: -92, s: 1, panel: 'S-7', textoPanel: '40' }], ...x });

const [ESTE, NORTE, OESTE, SUR] = [0, 1, 2, 3], CALLE = { clase: 'calle', vista: 70, encuadre: 20 }, C = (id, x) => ({ id, nombre: id, tipo: 'turismo', color: GRIS, ...x });
// MT-19: la cola parada y el averiado del arcén
const PARADO = { parado: true }, COLA19 = [[1, [-46, -38, -29.5, -21, -12.5]], [1, [13, 21.5, 30, 39, 48]], [2, [-43, -34, -25, -16, -7, 2, 11, 20, 29, 38, 47]]].flatMap(([carril, us], k) => us.map((u, i) => C('Q' + k + i, { nombre: 'Coche', carril, u, color: [GRIS, BLANCO, NARANJA, VERDE, ROJO][(i + k * 2) % 5], ...PARADO })));

// MT-15: la cola del semáforo; el tercero abre la puerta
const COLA15 = tP => [8.4, 15, 21.8, 28.6, 35.4].map((a, i) => ({ id: 'P' + (i + 1), nombre: 'Coche', tipo: 'turismo', color: [BLANCO, GRIS, ROJO, VERDE, NARANJA][i], ...(i === 2 ? { modelo: 'peugeot_308', puerta: { t: tP, lado: 'izq', mira: false } } : {}), ruta: { fijo: { brazo: SUR, a, b: 2.25, sentido: 'llega' } } }));

export const GRUPOS_X_MOTOS = [{ id: 'x_motos', nombre: 'Motos al límite' }];
export const ESCENAS_X_MOTOS = [
  {
    id: 'MT-01', ...g, corto: 'Se cierra de delante', titulo: 'Frenar tumbado: la rueda delantera se cierra', lado: 'D', dur: 16, via: CURVA('der', 33), motos: {}, norma: T45, fuente: CONSEJO,
    mirada: { t: 3.4, pista: 'la curva se acerca y no has frenado', donde: { u: -26, der: 1.75 }, conflicto: 'Si no frenas ahora, en recto, tendrás que hacerlo tumbado.', falsas: ['el campo de la derecha', 'el árbol del fondo'] },
    variantes: [
      { n: 'Bien: frena en recta y suelta', ok: true, cola: 1.5,
        actores: [motoA({ u: -84, v: 60, vel: 60, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 40, suceso: 'frena' }, marca({ u: -26 }, 'suelta'), marca({ u: 6 }, 'gira'), { cuando: { u: 40 }, haz: 'vel', v: 60, suceso: 'sale' }] })],
        textos: { inicio: 'Vas en moto hacia una curva a la derecha.', 'A:frena': 'Frenas en la recta, con la moto derecha. Ahí la goma tiene todo el agarre para frenar.', 'A:suelta': 'Sueltas el freno y entonces inclinas.', 'A:gira': 'Ahora todo el agarre se va en girar. No tocas el freno.', 'A:sale': 'Se abre la curva: gas suave.', fin: 'La goma reparte: lo que gastas en frenar no lo tienes para girar.' } },
      { n: 'Mal: frena tumbado', ok: false, cola: 3,
        actores: [motoA({ u: -84, v: 60, vel: 60, atento: false, plan: [marca({ t: 1 }, 'sigue'), { cuando: { u: -30 }, haz: 'vel', v: 49 }, { cuando: { u: 6 }, haz: 'frena', dec: 4, hasta: 30, suceso: 'tarde' }], caida: { como: 'delante', en: { tras: 'A:tarde', mas: 0.75 }, lado: 'der' } })],
        textos: { inicio: 'Vas en moto hacia una curva a la derecha.', 'A:sigue': 'En la recta no frenas; solo cortas gas al final.', 'A:tarde': 'Ya tumbado te ves pasado y aprietas el freno delantero.', choque: 'La rueda delantera se cierra. No avisa.', 'A:quieto': 'La moto cae hacia dentro y tú resbalas detrás.', fin: 'Ya gastabas casi todo el agarre en girar. Al frenar, le pediste más del que había.' } },
    ],
  },
  {
    id: 'MT-02', ...g, corto: 'Gas de más, tumbado', titulo: 'Acelerar de golpe con la moto inclinada', lado: 'I', dur: 16, via: CURVA('izq', 33), motos: {}, norma: T45, fuente: CONSEJO,
    mirada: { t: 6.8, pista: 'tu gas con la moto aún inclinada', donde: { u: 14, der: 1.75 }, conflicto: 'La rueda de atrás ya va cargada con la curva: no admite un acelerón.', falsas: ['la recta del fondo', 'el árbol de la izquierda'] },
    variantes: [
      { n: 'Bien: gas según se levanta', ok: true, cola: 1.5,
        actores: [motoA({ u: -78, v: 56, vel: 56, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 37, suceso: 'frena' }, { cuando: { u: 14 }, haz: 'vel', v: 40, suceso: 'poco' }, { cuando: { u: 42 }, haz: 'vel', v: 80, suceso: 'gas' }] })],
        textos: { inicio: 'Vas en moto hacia una curva a la izquierda.', 'A:frena': 'Bajas la velocidad antes de entrar.', 'A:poco': 'Aún inclinado: gas muy suave, solo para sostener la moto.', 'A:gas': 'La moto se levanta. Cuanto más derecha, más gas admite.', fin: 'Gas y tumbada van al revés: si sube uno, baja la otra.' } },
      { n: 'Mal: acelerón inclinado', ok: false, cola: 3,
        actores: [motoA({ u: -78, v: 56, vel: 56, atento: false, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 38, suceso: 'frena' }, { cuando: { u: 8 }, haz: 'vel', v: 90, suceso: 'gas' }], caida: { como: 'gas', en: { tras: 'A:gas', mas: 0.75 }, lado: 'izq' } })],
        textos: { inicio: 'Vas en moto hacia una curva a la izquierda.', 'A:frena': 'Bajas la velocidad antes de entrar.', 'A:gas': 'En plena curva abres gas de golpe.', choque: 'La rueda de atrás se va hacia fuera.', 'A:quieto': 'La moto se cruza y cae del lado de dentro.', fin: 'La rueda de atrás empuja y aguanta la curva a la vez. Con un acelerón no llega para las dos cosas.' } },
    ],
  },
  {
    id: 'MT-03', ...g, corto: 'Te lanza por encima', titulo: 'La rueda de atrás vuelve a agarrar de golpe', lado: 'I', dur: 16, via: CURVA('izq', 33, { encuadre: 24 }), motos: {}, norma: T45, fuente: CONSEJO,
    mirada: { t: 7.3, pista: 'la rueda de atrás, que se está yendo', donde: 'A', conflicto: 'Si cortas gas de golpe, agarra de repente y te lanza.', falsas: ['el borde del arcén', 'la salida de la curva'] },
    variantes: [
      { n: 'Bien: mantiene y levanta poco a poco', ok: true, cola: 1.5,
        actores: [motoA({ u: -78, v: 56, vel: 56, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 35, suceso: 'frena' }, { cuando: { u: 4 }, haz: 'vel', v: 40, suceso: 'gas' }, { cuando: { tras: 'A:gas', mas: 1.5 }, haz: 'vel', v: 36, suceso: 'calma' }, { cuando: { u: 44 }, haz: 'vel', v: 70 }], meneo: [{ en: { tras: 'A:gas', mas: 0.6 }, que: 'patina', dur: 1.5, amp: 0.28, lado: 'izq', suceso: 'patina' }] })],
        textos: { inicio: 'Vas en moto hacia una curva a la izquierda.', 'A:gas': 'Te pasas un poco con el gas y la rueda de atrás se va.', 'A:calma': 'No cortas de golpe. Aflojas despacio, miras a la salida y la rueda se recoge sola.', fin: 'Si se va de atrás, nada de golpes: ni cortar gas ni soltar el freno de repente.' } },
      { n: 'Mal: corta el gas de golpe', ok: false, cola: 3,
        actores: [motoA({ u: -78, v: 56, vel: 56, atento: false, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 35, suceso: 'frena' }, { cuando: { u: 4 }, haz: 'vel', v: 40, suceso: 'gas' }], meneo: [{ en: { tras: 'A:gas', mas: 0.6 }, que: 'patina', dur: 0.9, amp: 0.28, lado: 'izq', queda: true }], caida: { como: 'encima', en: { tras: 'A:gas', mas: 1.5 }, lado: 'izq' } })],
        textos: { inicio: 'Vas en moto hacia una curva a la izquierda.', 'A:gas': 'Te pasas con el gas y la rueda de atrás se va.', choque: 'Del susto cortas el gas de golpe.', 'A:quieto': 'La rueda agarra de repente. La moto se endereza de un latigazo y te lanza. Sales por encima, hacia fuera de la curva.', fin: 'Al agarrar cruzada, la rueda convierte el resbalón en un muelle. El susto se pasa con la mano quieta.' } },
    ],
  },
  {
    id: 'MT-04', ...g, corto: 'El manillar se sacude', titulo: 'El manillar empieza a dar sacudidas', lado: 'D', dur: 16, via: { clase: 'convencional', vmax: 90, vista: 130, encuadre: 26, senales: [{ tipo: 'P-15a', u: -96, s: 1 }] }, motos: { suelo: [{ que: 'parche', u: -46, der: 1.75, largo: 5, ancho: 2.6 }] },
    norma: T46, fuente: 'Consejo. Las fuentes no coinciden en qué hacer con el gas: que lo confirme un instructor de moto',
    mirada: { t: 1.6, pista: 'el parche del asfalto, delante', donde: { u: -46, der: 1.75 }, conflicto: 'Al pisarlo rápido, el manillar puede empezar a sacudirse.', falsas: ['los hitos del arcén', 'la línea del centro'] },
    variantes: [
      { n: 'Bien: manos sueltas y sin frenar', ok: true, cola: 1.5,
        actores: [motoA({ u: -92, v: 68, vel: 68, plan: [marca({ u: -44 }, 'sacude'), { cuando: { tras: 'A:sacude', mas: 1.7 }, haz: 'vel', v: 56, suceso: 'calma' }, marca({ tras: 'A:sacude', mas: 4.3 }, 'pasa')], meneo: [{ en: { u: -44 }, que: 'sacude', dur: 3.4, amp: 0.17, acaba: true }] })],
        textos: { inicio: 'Vas en moto a 68. Delante, el asfalto está parcheado.', 'A:sacude': 'La rueda delantera salta en el parche y el manillar empieza a sacudirse.', 'A:calma': 'Sujetas sin apretar, aprietas las rodillas contra el depósito y dejas que baje la velocidad.', 'A:pasa': 'La moto se endereza sola.', fin: 'La moto quiere ir recta. Si no le estorbas con los brazos, la sacudida se apaga.' } },
      { n: 'Mal: se agarra fuerte y frena', ok: false, cola: 3,
        actores: [motoA({ u: -92, v: 68, vel: 68, atento: false, plan: [marca({ u: -44 }, 'sacude'), { cuando: { tras: 'A:sacude', mas: 1.5 }, haz: 'frena', dec: 3.5, hasta: 38, suceso: 'aprieta' }], meneo: [{ en: { u: -44 }, que: 'sacude', dur: 3, amp: 0.34 }], caida: { como: 'sacude', en: { tras: 'A:sacude', mas: 3 }, lado: 'der' } })],
        textos: { inicio: 'Vas en moto a 68. Delante, el asfalto está parcheado.', 'A:sacude': 'La rueda delantera salta en el parche y el manillar empieza a sacudirse.', 'A:aprieta': 'Te agarras con fuerza y frenas a fondo. Cada sacudida es mayor que la anterior.', choque: 'El manillar se cruza del todo.', 'A:quieto': 'La moto te tira.', fin: 'Al agarrarte rígido, tus brazos devuelven cada sacudida. Y al frenar cargas la rueda que está bailando.' } },
    ],
  },
  {
    id: 'MT-05', ...g, corto: 'Rueda de atrás bloqueada', titulo: 'La rueda trasera se bloquea al frenar', lado: 'D', dur: 15, via: { clase: 'convencional', vmax: 60, vista: 110, encuadre: 24 }, motos: {}, norma: 'RGC arts. 45 y 54.1. La técnica es un consejo', fuente: CONSEJO,
    mirada: { t: 1.7, pista: 'las luces de freno del coche', donde: 'B', conflicto: 'Vas a tener que frenar fuerte, y la rueda de atrás se bloquea antes.', falsas: ['el arcén de la derecha', 'el carril contrario vacío'] },
    variantes: [
      { n: 'Bien: suelta y vuelve a apretar', ok: true, cola: 2,
        actores: [motoA({ u: -78, v: 58, vel: 58, distancia: 2.4, plan: [{ cuando: { tras: 'B:frena', mas: 0.6 }, haz: 'frena', dec: 4.6, hasta: 40, suceso: 'frena' }, { cuando: { tras: 'A:frena', mas: 1.1 }, haz: 'frena', dec: 2.5, hasta: 36, suceso: 'afloja' }, { cuando: { tras: 'A:afloja', mas: 0.5 }, haz: 'para', u: 7, suceso: 'vuelve' }], meneo: [{ en: { tras: 'A:frena', mas: 0.35 }, que: 'bloquea', dur: 0.95, amp: 0.09, lado: 'der' }] }), B({ u: -36, v: 56, vel: 56, plan: [{ cuando: { t: 1.6 }, haz: 'para', u: 14, suceso: 'frena' }] })],
        textos: { inicio: 'Vas en moto, sin ABS, detrás de B.', 'A:frena': 'B frena. Aprietas de más y la de atrás se bloquea.', 'A:afloja': 'Sigues recto, sueltas un poco y vuelves a apretar, más suave y con los dos frenos.', fin: 'Bloqueada, la rueda ni frena bien ni te sostiene. Recto y aflojando, vuelve a agarrar.' } },
      { n: 'Mal: bloqueada y girando', ok: false, cola: 3,
        actores: [motoA({ u: -66, v: 58, vel: 58, atento: false, plan: [{ cuando: { tras: 'B:frena', mas: 0.9 }, haz: 'frena', dec: 4.5, hasta: 50, suceso: 'frena' }, { cuando: { tras: 'A:frena', mas: 0.5 }, haz: 'carril', orilla: 1.7, int: false, cede: false, dur: 1.7, sigue: true, suceso: 'esquiva' }, { cuando: { tras: 'A:esquiva', mas: 0.02 }, haz: 'frena', dec: 4.5, hasta: 18 }], meneo: [{ en: { tras: 'A:frena', mas: 0.25 }, que: 'bloquea', dur: 0.85, amp: 0.14, lado: 'der', queda: true }], caida: { como: 'cruza', en: { tras: 'A:frena', mas: 1.1 }, lado: 'der', patina: 0.5 } }), B({ u: -36, v: 56, vel: 56, plan: [{ cuando: { t: 1.6 }, haz: 'para', u: 14, suceso: 'frena' }] })],
        textos: { inicio: 'Vas en moto, sin ABS, detrás de B y algo cerca.', 'A:frena': 'B frena. Bloqueas la de atrás, sigues apretando y giras para esquivarlo.', choque: 'La de atrás adelanta a la de delante: la moto se cruza.', 'A:quieto': 'Al suelo, sin haber tocado a nadie.', fin: 'Una rueda bloqueada resbala hacia donde quiera. Primero se suelta; después se gira.' } },
    ],
  },
  {
    id: 'MT-06', ...g, corto: 'La junta que encarrila', titulo: 'Un raíl o una junta larga en el suelo', lado: 'D', dur: 15, via: { clase: 'calle', vista: 70, encuadre: 20, w: 3.4 }, motos: { agarre: false, suelo: [{ que: 'junta', rail: true, pts: [[-30, 0.1], [22, 3.3]] }] },
    norma: T46, fuente: CONSEJO,
    mirada: { t: 2.6, pista: 'el raíl que cruza tu carril', donde: { u: -20, der: 0.72 }, conflicto: 'Va casi en paralelo a ti: si metes la rueda, no podrás corregir.', falsas: ['los escaparates de la derecha', 'la acera de enfrente'] },
    variantes: [
      { n: 'Bien: la cruza de través', ok: true, cola: 1.5,
        actores: [motoA({ u: -56, v: 30, vel: 30, orilla: 0.95, plan: [{ cuando: { t: 1.5 }, haz: 'vel', v: 22, suceso: 'afloja' }, { cuando: { u: -11.5 }, haz: 'carril', orilla: -1.05, int: false, cede: false, dur: 1.5, suceso: 'cruza', sigue: true }, { cuando: { u: 12 }, haz: 'vel', v: 30, suceso: 'sigue' }] })],
        textos: { inicio: 'Por esta calle pasaba un tranvía. Queda un raíl que cruza tu carril casi en paralelo.', 'A:afloja': 'Lo ves de lejos y aflojas antes.', 'A:cruza': 'Lo cruzas lo más de través que puedes, con la moto derecha y sin frenar.', 'A:sigue': 'Ya está. Sigues.', fin: 'Raíles, juntas largas, escalones entre carriles: de través, derecho y sin tocar el freno.' } },
      { n: 'Mal: lo toma en paralelo', ok: false, cola: 3,
        actores: [motoA({ u: -56, v: 30, vel: 30, orilla: 0.1, atento: false, plan: [marca({ t: 1.4 }, 'nove'), marca({ u: -5 }, 'pisa')], caida: { como: 'carril', en: { u: -1.5 }, lado: 'izq' } })],
        textos: { inicio: 'Por esta calle pasaba un tranvía. Queda un raíl que cruza tu carril casi en paralelo.', 'A:nove': 'No le das importancia y sigues recto.', 'A:pisa': 'La rueda entra en la ranura y ya va por donde manda el raíl.', choque: 'Quieres corregir y el manillar no obedece.', 'A:quieto': 'La moto se va al suelo a 30.', fin: 'Una moto se sostiene corrigiendo con el manillar. Si la rueda va encajada, no puedes corregir.' } },
    ],
  },
  {
    id: 'MT-07', ...g, corto: 'Bordillo de refilón', titulo: 'Rozar el bordillo con la rueda en paralelo', lado: 'D', dur: 15, via: { ...CALLE }, motos: { agarre: false }, norma: 'RGC arts. 43.1 y 45. La técnica es un consejo', fuente: CONSEJO,
    mirada: { t: 1.3, pista: 'la furgoneta pegada al centro', donde: 'B', conflicto: 'Te va a empujar hacia el bordillo. Afloja antes de arrimarte.', falsas: ['las tiendas de la izquierda', 'el banco de la acera'] },
    variantes: [
      { n: 'Bien: afloja y deja un metro', ok: true, cola: 1.5,
        actores: [motoA({ u: -52, v: 30, vel: 30, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 20, suceso: 'afloja' }, { cuando: { tras: 'A:afloja', mas: 0.3 }, haz: 'carril', orilla: 0.55, int: false, cede: false, dur: 1.6, sigue: true }, { cuando: { u: 14 }, haz: 'vel', v: 30, suceso: 'sigue' }] }), B({ tipo: 'furgo', u: 42, sentido: -1, orilla: -0.5, v: 26, vel: 26 })],
        textos: { inicio: 'Calle estrecha. De frente viene una furgoneta muy pegada al centro.', 'A:afloja': 'Aflojas y te arrimas, pero dejas un metro hasta el bordillo.', 'A:sigue': 'Ha pasado. Vuelves a tu sitio.', fin: 'Si alguna vez tienes que subir un bordillo: despacio, de frente y con la moto derecha. Nunca en paralelo.' } },
      { n: 'Mal: se pega al bordillo', ok: false, cola: 3,
        actores: [motoA({ u: -52, v: 30, vel: 30, atento: false, plan: [marca({ t: 1.4 }, 'sigue'), { cuando: { tras: 'A:sigue', mas: 0.3 }, haz: 'carril', orilla: 1.44, int: false, cede: false, dur: 2, sigue: true }, marca({ tras: 'A:sigue', mas: 2.2 }, 'roza')], caida: { como: 'bordillo', en: { tras: 'A:sigue', mas: 2.5 }, lado: 'der' } }), B({ tipo: 'furgo', u: 42, sentido: -1, orilla: -0.5, v: 26, vel: 26 })],
        textos: { inicio: 'Calle estrecha. De frente viene una furgoneta muy pegada al centro.', 'A:sigue': 'Sin aflojar, te arrimas del todo a la derecha.', 'A:roza': 'La rueda delantera roza el bordillo en paralelo.', choque: 'No sube: resbala contra el canto y no deja corregir.', 'A:quieto': 'La moto se queda en el canto. Tú sigues por la acera.', fin: 'De refilón, un bordillo es un raíl: la rueda no lo sube y tú ya no la puedes mover.' } },
    ],
  },
  {
    id: 'MT-08', ...g, corto: 'La zanja te atrapa', titulo: 'Una zanja a lo largo de tu carril', lado: 'D', dur: 15, via: { ...CALLE, vista: 80, senales: [{ tipo: 'P-18', u: -52, s: 1 }] }, motos: { agarre: false, suelo: [{ que: 'zanja', u0: -6, u1: 17, der: 2.4, ancho: 0.5 }] }, norma: 'RGC arts. 45, 60.2 y 148', fuente: CONSEJO,
    mirada: { t: 2.4, pista: 'el hueco a lo largo del carril', donde: { u: -5, der: 2.4 }, conflicto: 'La rueda cabe justo dentro de la zanja.', falsas: ['los portales de la izquierda', 'el carril contrario'] },
    variantes: [
      { n: 'Bien: cambia de línea antes', ok: true, cola: 1.5,
        actores: [motoA({ u: -64, v: 30, vel: 30, orilla: 0.8, plan: [{ cuando: { t: 1.8 }, haz: 'vel', v: 22, suceso: 've' }, { cuando: { tras: 'A:ve', mas: 1 }, haz: 'carril', orilla: -0.75, int: false, cede: false, dur: 2, sigue: true, suceso: 'cambia' }, { cuando: { u: 20 }, haz: 'vel', v: 30, suceso: 'sigue' }] })],
        textos: { inicio: 'Obras en la calle. Hay una zanja abierta a lo largo de tu carril.', 'A:ve': 'Miras lejos, la ves a tiempo y aflojas.', 'A:cambia': 'Cambias de línea antes de llegar, con la moto derecha.', 'A:sigue': 'Pasada la obra, sigues.', fin: 'En obras vas por donde te marcan y despacio. Para una moto, un hueco a lo largo es peor que uno de través.' } },
      { n: 'Mal: la rueda cae dentro', ok: false, cola: 3,
        actores: [motoA({ u: -64, v: 30, vel: 30, orilla: 0.8, atento: false, plan: [marca({ t: 1.8 }, 'nove'), marca({ u: -14.5 }, 'tarde')], caida: { como: 'zanja', en: { u: -6.1 }, lado: 'der' } })],
        textos: { inicio: 'Obras en la calle. Hay una zanja abierta a lo largo de tu carril.', 'A:nove': 'Vas mirando justo delante de la rueda.', 'A:tarde': 'La ves cuando ya estás encima.', 'A:cae': 'La rueda delantera cae dentro.', choque: 'La moto se clava. Tú no: sales por delante del manillar.', fin: 'La moto pasó de 30 a cero en un metro. Nada te sujeta a ella.' } },
    ],
  },
  {
    id: 'MT-09', ...g, corto: 'Grietas selladas', titulo: 'Asfalto roto y grietas selladas en plena curva', lado: 'D', dur: 15, via: CURVA('der', 36), motos: { suelo: [{ que: 'grietas', u0: -4, u1: 24, der0: 0.35, der1: 3.3, n: 11 }, { que: 'parche', u: 27, der: 1.9, largo: 4, ancho: 2 }] }, norma: T46, fuente: CONSEJO,
    mirada: { t: 3, pista: 'el suelo cambia de color en la curva', donde: { u: 2, der: 1.75 }, conflicto: 'Las tiras de brea agarran menos: hay que llegar más despacio.', falsas: ['el árbol del fondo', 'el panel de la curva'] },
    variantes: [
      { n: 'Bien: frena antes y va menos tumbado', ok: true, cola: 1.5,
        actores: [motoA({ u: -80, v: 56, vel: 56, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 30, suceso: 'mira' }, marca({ u: -4 }, 'pisa'), { cuando: { u: 30 }, haz: 'vel', v: 50, suceso: 'sale' }] })],
        textos: { inicio: 'Vas en moto hacia una curva con el asfalto remendado.', 'A:mira': 'Miras lejos: el suelo cambia de color. Frenas antes, en recto.', 'A:pisa': 'Pasas por encima despacio, poco inclinado y sin tocar el freno.', 'A:sale': 'Asfalto bueno otra vez.', fin: 'La brea de las grietas agarra menos que el asfalto, sobre todo mojada o con calor. Se cruza lo más derecho posible.' } },
      { n: 'Mal: tumbado encima de la brea', ok: false, cola: 3,
        actores: [motoA({ u: -80, v: 56, vel: 56, atento: false, plan: [marca({ t: 1 }, 'nove'), { cuando: { u: -30 }, haz: 'vel', v: 47 }, marca({ u: -2 }, 'pisa')], caida: { como: 'salta', en: { tras: 'A:pisa', mas: 0.8 }, lado: 'der' } })],
        textos: { inicio: 'Vas en moto hacia una curva con el asfalto remendado.', 'A:nove': 'No te fijas en el suelo y entras como siempre.', 'A:pisa': 'Muy inclinado, pisas una tira de brea.', choque: 'La rueda da un salto de lado y ya no recupera.', 'A:quieto': 'La moto se va hacia dentro.', fin: 'La curva era la misma. El suelo, no.' } },
    ],
  },
  {
    id: 'MT-10', ...g, corto: 'Neumáticos fríos', titulo: 'La primera curva con las ruedas frías', lado: 'I', dur: 15, via: CURVA('izq', 33), motos: { mu: 0.5 }, norma: 'RGC arts. 17.1 y 45. La técnica es un consejo', fuente: CONSEJO,
    mirada: { t: 3, pista: 'la primera curva con la moto fría', donde: { u: -10, der: 1.75 }, conflicto: 'Las gomas todavía no agarran como siempre.', falsas: ['el campo de la izquierda', 'el árbol del fondo'] },
    variantes: [
      { n: 'Bien: los primeros kilómetros, suave', ok: true, cola: 1.5,
        actores: [motoA({ u: -72, v: 50, vel: 50, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 28, suceso: 'suave' }, marca({ u: 4 }, 'gira'), { cuando: { u: 40 }, haz: 'vel', v: 50, suceso: 'sale' }] })],
        textos: { inicio: 'Mañana fría. Acabas de arrancar la moto.', 'A:suave': 'Las gomas aún están frías. Entras más despacio de lo que podrías.', 'A:gira': 'Poca inclinación y gas muy suave.', 'A:sale': 'Se calientan rodando, poco a poco.', fin: 'En frío la goma está más dura y agarra menos. Los primeros kilómetros son para calentarla.' } },
      { n: 'Mal: como si llevara una hora', ok: false, cola: 3,
        actores: [motoA({ u: -72, v: 50, vel: 50, atento: false, plan: [marca({ t: 1 }, 'normal'), { cuando: { u: -28 }, haz: 'vel', v: 43 }, marca({ u: 4 }, 'gira')], caida: { como: 'delante', en: { tras: 'A:gira', mas: 0.8 }, lado: 'izq' } })],
        textos: { inicio: 'Mañana fría. Acabas de arrancar la moto.', 'A:normal': 'Vas como cualquier otro día.', 'A:gira': 'Te tumbas lo de siempre, pero la goma no da lo de siempre.', choque: 'La rueda delantera se va.', 'A:quieto': 'Al suelo en la primera curva.', fin: 'Con las ruedas calientes habría aguantado. En frío, el círculo de agarre es más pequeño.' } },
    ],
  },
  {
    id: 'MT-11', ...g, corto: 'Contra un costado', titulo: 'Un coche gira a la izquierda delante de tu moto', lado: 'T', dur: 16, urbana: true, cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, senal: ['ceda', '', 'ceda', ''] }, motos: { agarre: false }, senales: [{ tipo: 'R-301', texto: '50', q: SUR, d: 34 }, { tipo: 'R-301', texto: '50', q: NORTE, d: 34 }], norma: 'RGC arts. 45, 74.1 y 75.1', fuente: 'Norma. El dedo en el freno es un consejo',
    mirada: { t: 3.2, pista: 'el coche que va a girar', donde: 'B', conflicto: 'Tiene que cederte, pero puede que no te haya visto.', falsas: ['los árboles de la acera', 'los coches que no hay detrás'] },
    variantes: [
      { n: 'Bien: dedo en el freno', ok: true, cola: 1.5,
        actores: [motoA({ ruta: { entra: SUR, cEnt: 0 }, dLin: 67, v0: 48, vel: { llega: 38, linea: 34, cruza: 34, sale: 48 }, avisos: [{ t: 1.6, suceso: 'afloja' }] }), B({ ruta: { entra: NORTE, gira: 'izq', cEnt: 0 }, dLin: 28, v0: 28, vel: { llega: 28, giro: 18, sale: 30 }, modelo: 'megane2' })],
        textos: { inicio: 'Vas en moto y tienes la prioridad. Enfrente, un coche con el intermitente izquierdo.', 'A:afloja': 'No sabes si te ha visto. Levantas el gas y pones un dedo en el freno.', 'B:cedeCentro': 'El coche espera a que pases, como tiene que hacer.', fin: 'Quien gira cede. Pero una moto se ve poco: llegar más despacio te deja sitio por si no te ve.' } },
      { n: 'Mal: el coche gira y no te da tiempo', ok: false, cola: 3,
        actores: [motoA({ ruta: { entra: SUR, cEnt: 0 }, dLin: 67, v0: 48, vel: { llega: 48, linea: 48, cruza: 48, sale: 48 }, atento: false, reac: 1.1, avisos: [{ t: 1.6, suceso: 'sigue' }], caida: { como: 'choque' } }), B({ ruta: { entra: NORTE, gira: 'izq', cEnt: 0 }, dLin: 28, v0: 28, vel: { llega: 28, giro: 18, sale: 30 }, ignora: ['A'], atento: false, modelo: 'megane2' })],
        textos: { inicio: 'Vas en moto y tienes la prioridad. Enfrente, un coche con el intermitente izquierdo.', 'A:sigue': 'Das por hecho que te ha visto y no aflojas.', 'B:entra': 'No te ha visto. Gira.', choque: 'La moto se para contra la chapa.', 'A:quieto': 'Tú sigues a la velocidad que llevabas.', fin: 'La culpa es de quien gira. El que sale de la moto eres tú.' } },
    ],
  },
  {
    id: 'MT-12', ...g, corto: 'Capó y parabrisas', titulo: 'Abrirse en la curva y encontrarse un coche de frente', lado: 'D', dur: 16, via: CURVA('der', 40, { linea: [[400, 'continua']] }), motos: { agarre: false }, norma: 'RGC arts. 29.1 y 45', fuente: 'Norma. La técnica es un consejo',
    mirada: { t: 3.6, pista: 'la curva que no deja ver', donde: { u: -8, der: 1.75 }, conflicto: 'Si entras pasado te abrirás, y puede venir alguien.', falsas: ['el campo de la derecha', 'el arcén'] },
    variantes: [
      { n: 'Bien: más despacio y por su lado', ok: true, cola: 1.5,
        actores: [motoA({ u: -86, v: 58, vel: 58, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 40, suceso: 'frena' }, marca({ u: -6 }, 'gira'), { cuando: { u: 40 }, haz: 'vel', v: 58, suceso: 'sale' }] }), B({ u: 86, sentido: -1, v: 42, vel: 42, modelo: 'megane2' })],
        textos: { inicio: 'Vas en moto hacia una curva a la derecha. No ves qué viene.', 'A:frena': 'Frenas antes, lo justo para poder ceñirte.', 'A:gira': 'Miras a la salida y trazas dentro de tu carril.', 'A:sale': 'El coche pasa por el suyo y tú por el tuyo.', fin: 'En una curva sin visibilidad, tu carril es todo el sitio que tienes.' } },
      { n: 'Mal: entra pasado y se abre', ok: false, cola: 3,
        actores: [motoA({ u: -86, v: 58, vel: 58, atento: false, plan: [marca({ t: 1 }, 'sigue'), { cuando: { u: -13 }, haz: 'carril', orilla: -3.35, int: false, cede: false, dur: 1.7, sigue: true, suceso: 'abre' }], caida: { como: 'choque', sube: 1.6 } }), B({ u: 86, sentido: -1, v: 42, vel: 42, modelo: 'megane2' })],
        textos: { inicio: 'Vas en moto hacia una curva a la derecha. No ves qué viene.', 'A:sigue': 'No frenas.', 'A:abre': 'Vas pasado: la moto se abre y cruza la línea.', choque: 'Contra el morro del coche.', 'A:quieto': 'La moto se para en seco. Tú pasas por encima del capó.', fin: 'De frente se suman las dos velocidades. Y en moto no hay nada entre tú y el parabrisas.' } },
    ],
  },
  {
    id: 'MT-13', ...g, corto: 'Furgoneta: una pared', titulo: 'Alcanzar por detrás a una furgoneta', lado: 'I', dur: 15, via: { clase: 'calle', carriles: 2, vista: 90, encuadre: 22 }, motos: { agarre: false }, norma: 'RGC art. 54.1', fuente: 'Norma',
    mirada: { t: 1.7, pista: 'la furgoneta que te tapa todo', donde: 'B', conflicto: 'No ves por qué puede frenar. Tu distancia es lo único que tienes.', falsas: ['los escaparates', 'el carril de la izquierda'] },
    variantes: [
      { n: 'Bien: guarda la distancia', ok: true, cola: 1.5,
        actores: [motoA({ u: -76, v: 48, vel: 48, carril: 1, distancia: 2.6, orilla: -0.5, plan: [{ cuando: { tras: 'B:frena', mas: 0.7 }, haz: 'para', u: -7, suceso: 'frena' }] }), B({ tipo: 'furgo', color: BLANCO, u: -40, carril: 1, v: 48, vel: 48, plan: [{ cuando: { t: 2 }, haz: 'para', u: 2, suceso: 'frena' }] })],
        textos: { inicio: 'Vas en moto detrás de una furgoneta. No ves nada de lo que pasa delante.', 'A:frena': 'La furgoneta frena de golpe. Tienes sitio: frenas progresivo, con los dos frenos.', fin: 'Detrás de algo que no te deja ver, más distancia. Es lo único que tienes para reaccionar.' } },
      { n: 'Mal: va pegado', ok: false, cola: 3,
        actores: [motoA({ u: -52.5, v: 48, vel: 48, carril: 1, distancia: 0.4, orilla: -0.5, atento: false, reac: 1.1, plan: [marca({ t: 1 }, 'pegado'), { cuando: { tras: 'B:frena', mas: 1 }, haz: 'frena', dec: 5, hasta: 10, suceso: 'frena' }], caida: { como: 'choque' } }), B({ tipo: 'furgo', color: BLANCO, u: -40, carril: 1, v: 48, vel: 48, plan: [{ cuando: { t: 2 }, haz: 'para', u: 2, suceso: 'frena' }] })],
        textos: { inicio: 'Vas en moto detrás de una furgoneta. No ves nada de lo que pasa delante.', 'A:pegado': 'Vas a menos de un segundo.', 'B:frena': 'La furgoneta frena de golpe y ya no queda sitio.', choque: 'Contra las puertas de atrás.', fin: 'Un coche tiene capó y luna inclinada. Una furgoneta es plana: el cuerpo se para donde ella.' } },
    ],
  },
  {
    id: 'MT-14', ...g, corto: 'Debajo del camión', titulo: 'Un camión largo cruza y no frenas a tiempo', lado: 'I', dur: 20, urbana: true, limite: 50, senales: [{ tipo: 'R-301', texto: '50', q: OESTE, d: 40 }], cruce: { forma: 'cruz', carriles: 1, w: 3.7, senal: ['', 'ceda', '', 'ceda'] }, motos: { agarre: false }, norma: 'RGC arts. 45 y 46.1.b', fuente: 'Norma. La técnica es un consejo',
    mirada: { t: 2.2, pista: 'el remolque que aún no ha pasado', donde: 'T', conflicto: 'La cabina ya cruza, pero detrás viene todo el remolque.', falsas: ['los bolardos de la esquina', 'la calle del fondo'] },
    variantes: [
      { n: 'Bien: lo ve cruzar y espera', ok: true, cola: 1.5, finCon: 'A',
        actores: [motoA({ ruta: { entra: OESTE, cEnt: 0 }, dLin: 62, v0: 46, vel: { llega: 30, linea: 8, cruza: 20, sale: 40 }, avisos: [{ t: 1.2, suceso: 'afloja' }, { t: 4.4, suceso: 'espera' }] }), C('T', { nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: SUR, cEnt: 0 }, dLin: 5.5, v0: 10, vel: { llega: 10, linea: 10, cruza: 9, sale: 14 }, ignora: ['A'] })],
        textos: { inicio: 'Vas en moto. En el cruce, un camión ya está pasando.', 'A:afloja': 'Es largo y va lento: tarda. Levantas gas y frenas pronto.', 'A:espera': 'Llegas casi parado y dejas que salga el remolque entero.', fin: 'Un camión que cruza tapa la calle varios segundos. Se cuenta el remolque, no la cabina.' } },
      { n: 'Mal: cree que le da tiempo', ok: false, cola: 3,
        actores: [motoA({ ruta: { entra: OESTE, cEnt: 0 }, dLin: 62, v0: 46, vel: { llega: 46, linea: 46, cruza: 46, sale: 46 }, ignora: ['T'], atento: false, reac: 9, avisos: [{ t: 1.2, suceso: 'sigue' }, { t: 3.3, suceso: 'tarde' }], caida: { como: 'delante', en: { t: 3.95 }, lado: 'izq', frenan: { T: 0.5 } } }), C('T', { nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: SUR, cEnt: 0 }, dLin: 5.5, v0: 10, vel: { llega: 10, linea: 10, cruza: 9, sale: 14 }, ignora: ['A'] })],
        textos: { inicio: 'Vas en moto. En el cruce, un camión ya está pasando.', 'A:sigue': 'Ves pasar la cabina y das por hecho que se quita.', 'A:tarde': 'Queda todo el remolque. Aprietas el freno a fondo.', choque: 'La rueda delantera se bloquea y te vas al suelo.', 'A:quieto': 'Los bajos quedan a la altura de quien va tumbado: ahí no hay carrocería que pare.', fin: 'Entre las ruedas de un remolque hay un hueco. Nunca vayas a su lado ni llegues a él sin poder parar.' } },
    ],
  },
  {
    id: 'MT-15', ...g, corto: 'Puerta en el atasco', titulo: 'Pasas entre la cola y alguien abre la puerta', lado: 'D', dur: 18, urbana: true, cruce: { forma: 'cruz', carriles: 1, semaforo: { ciclo: [{ dur: 40, verde: [0, 2] }, { dur: 20, verde: [NORTE, SUR] }], ambar: 3, despeje: 1.5, t0: 5 } }, motos: { agarre: false }, norma: 'RGC arts. 45 y 114.1', fuente: 'Norma. Ir despacio y con un dedo en el freno es un consejo',
    mirada: { t: 4.6, pista: 'los coches parados y sus puertas', donde: 'P3', conflicto: 'Cualquiera puede bajarse sin mirar.', falsas: ['el semáforo en rojo', 'la acera de la derecha'] },
    variantes: [
      { n: 'Bien: despacio y mirando ruedas y puertas', ok: true, cola: 2,
        actores: [motoA({ ruta: { entra: SUR, bEnt: 0.62 }, dLin: 50, v0: 14, vel: { llega: 14, linea: 14, cruza: 14, sale: 20 }, avisos: [{ t: 1.5, suceso: 'mira' }] }), ...COLA15(5.7)],
        textos: { inicio: 'Cola parada en el semáforo. Pasas despacio entre los coches y la línea del centro.', 'A:mira': 'A paso de persona corriendo, con un dedo en el freno. Miras si alguien se mueve dentro.', 'P3:abrePuerta': 'Se abre una puerta.', 'A:para': 'Te da tiempo a parar.', fin: 'Quien abre tiene que mirar antes. Pero en un atasco la gente se baja sin pensar en las motos.' } },
      { n: 'Mal: deprisa entre los coches', ok: false, cola: 3,
        actores: [motoA({ ruta: { entra: SUR, bEnt: 0.62 }, dLin: 74, v0: 38, vel: { llega: 38, linea: 38, cruza: 38, sale: 38 }, atento: false, reac: 1.1, avisos: [{ t: 1.5, suceso: 'corre' }], caida: { como: 'choque' } }), ...COLA15(5.7)],
        textos: { inicio: 'Cola parada en el semáforo. Pasas entre los coches y la línea del centro.', 'A:corre': 'Vas a casi 40, a un palmo de los retrovisores.', choque: 'Alguien abre sin mirar y das contra el canto de la puerta.', 'A:quieto': 'La moto se queda clavada. Tú no.', fin: 'La culpa es de quien abre. Pero a esa velocidad no había forma de evitarla.' } },
    ],
  },
  {
    id: 'MT-16', ...g, corto: 'La moto encima', titulo: 'Casi parado, en un giro muy cerrado', lado: 'D', dur: 18, urbana: true, cruce: { forma: 'cruz', carriles: 1 }, motos: { agarre: false }, norma: 'RGC arts. 17.1 y 76.1. La técnica es un consejo', fuente: CONSEJO,
    mirada: { t: 1.8, pista: 'la salida del giro, no el suelo', donde: { x: 6, y: -1.75 }, conflicto: 'Tan despacio, donde mires irás. Si miras al suelo, al suelo.', falsas: ['los escaparates de enfrente', 'la calle de la izquierda'] },
    variantes: [
      { n: 'Bien: mira a la salida', ok: true, cola: 1,
        actores: [motoA({ ruta: { entra: SUR, gira: 'der', cEnt: 0 }, dLin: 14, v0: 24, vel: { llega: 20, linea: 13, giro: 13, sale: 26 }, avisos: [{ t: 1.4, suceso: 'mira' }] })],
        textos: { inicio: 'Vas a girar a la derecha en una esquina muy cerrada.', 'A:mira': 'Giras la cabeza hacia la salida, no hacia el suelo.', 'A:gira': 'Un poco de gas y solo el freno de atrás. La moto no se vence.', fin: 'Despacio, el equilibrio lo dan la vista y un hilo de gas. Y si paras, el pie en firme y la moto derecha.' } },
      { n: 'Mal: freno delantero y manillar girado', ok: false, cola: 2.5,
        actores: [motoA({ ruta: { entra: SUR, gira: 'der', cEnt: 0 }, dLin: 14, v0: 24, vel: { llega: 20, linea: 9, giro: 6, sale: 6 }, atento: false, avisos: [{ t: 1.4, suceso: 'suelo' }], caida: { como: 'vence', en: { tras: 'A:gira', mas: 0.9 }, lado: 'der' } })],
        textos: { inicio: 'Vas a girar a la derecha en una esquina muy cerrada.', 'A:suelo': 'Miras al suelo, justo delante de la rueda.', 'A:gira': 'Casi parado, con el manillar girado, tocas el freno de delante.', choque: 'La moto se vence hacia dentro y ya no la aguantas.', 'A:quieto': 'Te pilla la pierna debajo.', fin: 'Son unos doscientos kilos. Cuando empieza a caerse, no se sujeta: se suelta y se aparta la pierna.' } },
    ],
  },
  {
    id: 'MT-17', ...g, corto: 'Caer con equipo', titulo: 'La misma caída, con equipo y en camiseta', lado: 'D', dur: 15, via: CURVA('der', 33), motos: { agarre: false, suelo: [{ que: 'gravilla', u: 7, der: 1.75, largo: 6, ancho: 2.4 }] }, norma: 'RGC art. 118.1 (en vigor desde el 1/10/2026): casco y calzado cerrado siempre; guantes en vías interurbanas. La chaqueta no es obligatoria', fuente: 'Norma. La chaqueta y el pantalón de moto son un consejo',
    mirada: { t: 4.6, pista: 'la gravilla en tu trazada', donde: { u: 7, der: 1.75 }, conflicto: 'Tumbado encima de piedras sueltas, la rueda se va.', falsas: ['el árbol del fondo', 'la línea del centro'] },
    variantes: [
      { n: 'Bien: chaqueta, guantes y botas', ok: true, cola: 3, motos: { ropa: 'equipo' },
        actores: [motoA({ u: -72, v: 52, vel: 52, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 40, suceso: 'va' }, marca({ u: -5 }, 'pisa')], caida: { como: 'delante', en: { u: 6.5 }, lado: 'der', atras: 7 } })],
        textos: { inicio: 'Vas en moto con casco, chaqueta, guantes y botas.', 'A:va': 'Curva a la derecha, a 40.', 'A:pisa': 'Hay gravilla en tu trazada y no la ves a tiempo.', choque: 'La rueda delantera se va.', 'A:quieto': 'Resbalas varios metros. Quien roza el asfalto es la ropa.', fin: 'La caída no la ha evitado la chaqueta. Lo que cambia es qué se gasta contra el suelo.' } },
      { n: 'Mal: camiseta y sin guantes', ok: false, cola: 3, motos: { ropa: 'camiseta' },
        actores: [motoA({ u: -72, v: 52, vel: 52, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 40, suceso: 'va' }, marca({ u: -5 }, 'pisa')], caida: { como: 'delante', en: { u: 6.5 }, lado: 'der', atras: 7, sinRopa: true } })],
        textos: { inicio: 'La misma moto, el mismo casco. Esta vez, en camiseta y sin guantes.', 'A:va': 'Curva a la derecha, a 40.', 'A:pisa': 'Hay gravilla en tu trazada y no la ves a tiempo.', choque: 'La rueda delantera se va.', 'A:quieto': 'La misma caída. Las manos van por delante, y los brazos no llevan nada.', fin: 'En carretera los guantes son obligatorios. La chaqueta no, pero el asfalto es el mismo.' } },
    ],
  },
  {
    id: 'MT-18', ...g, corto: 'Moto junto al camión', titulo: 'Semáforo en rojo: un hueco entre el camión y la acera', lado: 'I', dur: 30, urbana: true, cruce: { forma: 'cruz', carriles: 2, avanza: [SUR], semaforo: { ciclo: [{ dur: 12, verde: [0, 2] }, { dur: 30, verde: [NORTE, SUR] }], ambar: 3, despeje: 1.5, t0: 5 } }, motos: { agarre: false }, senales: [{ tipo: 'R-301', texto: '50', q: SUR, d: 40 }], norma: 'RGC arts. 76.1 y 82', fuente: 'Norma. Quedarse detrás es un consejo',
    mirada: { t: 5.4, pista: 'el intermitente derecho del camión', donde: 'T', conflicto: 'Va a girar hacia el hueco por el que cabes.', falsas: ['la zona para motos vacía', 'el semáforo en rojo'] },
    variantes: [
      { n: 'Bien: espera detrás', ok: true, cola: 1.5, finCon: 'A',
        actores: [motoA({ ruta: { entra: SUR, bEnt: 4.4, bSal: 5.2 }, dLin: 50, v0: 30, vel: { llega: 26, linea: 20, cruza: 26, sale: 30 }, hueco: 4 }), C('T', { nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: SUR, gira: 'der', cEnt: 1, cSal: 0, bEnt: 3.6, intDesde: 60 }, dLin: 4.3, v0: 0, vel: { llega: 20, giro: 9, sale: 25 } })],
        textos: { inicio: 'Vas en moto. Delante, un camión parado con el intermitente derecho.', 'A:para': 'Te quedas detrás, separado y donde te vea por el espejo.', 'T:gira': 'Verde. Se abre y el remolque barre toda la esquina.', 'A:entra': 'Cuando ha terminado, sigues tú.', fin: 'La zona avanzada para motos sirve si llegas a ella con sitio y tiempo. Por la derecha de un camión que va a girar, no.' } },
      { n: 'Mal: se cuela por la derecha', ok: false, cola: 3,
        actores: [motoA({ ruta: { entra: SUR, bEnt: 6.3, bSal: 6 }, dLin: 78, v0: 24, vel: { llega: 24, linea: 20, cruza: 20, sale: 24 }, ignora: ['T'], atento: false, reac: 1, avisos: [{ t: 7, suceso: 'cuela' }], caida: { como: 'choque' } }), C('T', { nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: SUR, gira: 'der', cEnt: 1, cSal: 0, bEnt: 3.6, intDesde: 60 }, dLin: 4.3, v0: 0, vel: { llega: 20, giro: 9, sale: 25 }, ignora: ['A'], cedeBici: false, atento: false })],
        textos: { inicio: 'Vas en moto. Delante, un camión parado con el intermitente derecho.', 'A:cuela': 'Ves hueco hasta la zona de motos y te metes. Desde la cabina no te ve.', 'T:gira': 'Verde. El camión arranca y gira.', choque: 'El remolque te cierra contra la acera.', fin: 'El hueco estaba porque el camión lo necesita para girar. Si no ves su cara en el espejo, él no te ve.' } },
    ],
  },
  {
    id: 'MT-19', ...g, corto: 'Fin del tramo motos', titulo: 'Vas en moto por el arcén autorizado y el tramo termina', lado: 'D', dur: 26, cerca: 34, via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 110, encuadre: 24, arcen: 2.5, arcenMotos: { u0: -110, u1: 4 }, senales: [{ tipo: 'cartel', u: 4, s: 1, texto: 'FIN|MOTOS POR ARCÉN' }] }, motos: { agarre: false }, norma: 'RGC arts. 36.3 y 74.2', fuente: 'Norma',
    mirada: { t: 5, pista: 'el cartel del final del tramo', donde: { u: 4, der: 10 }, conflicto: 'A partir de ahí el arcén ya no vale para circular.', falsas: ['los coches parados a tu izquierda', 'el campo de la derecha'] },
    variantes: [
      { n: 'Bien: intermitente y vuelve a la fila', ok: true, cola: 2,
        actores: [motoA({ u: -62, v: 25, vel: 25, carril: 'arcen', plan: [marca({ t: 1.5 }, 'va'), { cuando: { u: -30 }, haz: 'vel', v: 12, suceso: 'fin' }, { cuando: { u: -15 }, haz: 'carril', a: 1, avisa: 2.4, cede: false, dur: 2.2, suceso: 'vuelve' }, { haz: 'para', u: 5.6 }] }), ...COLA19, C('V', { nombre: 'Averiado', color: ROJO, carril: 'arcen', u: 36, parado: true, v16: true })],
        textos: { inicio: 'Autovía parada y tramo señalizado: aquí las motos pueden ir por el arcén.', 'A:va': 'Vas despacio, a menos de 30.', 'A:fin': 'Ves el cartel de fin. Aflojas y pones el intermitente izquierdo.', 'A:vuelve': 'Buscas un hueco, miras y te metes en la fila.', fin: 'El permiso vale solo entre los dos carteles. Fuera de ellos, el arcén no es para circular.' } },
      { n: 'Mal: sigue por el arcén', ok: false, espera: 'A:frena', cola: 2,
        actores: [motoA({ u: -62, v: 25, vel: 25, carril: 'arcen', reac: 0.9, plan: [marca({ t: 1.5 }, 'va'), marca({ u: 4 }, 'pasa'), { cuando: { u: 20 }, haz: 'para', u: 32.2, suceso: 'frena' }] }), ...COLA19, C('V', { nombre: 'Averiado', color: ROJO, carril: 'arcen', u: 36, parado: true, v16: true })],
        textos: { inicio: 'Autovía parada y tramo señalizado: aquí las motos pueden ir por el arcén.', 'A:va': 'Vas despacio, a menos de 30.', 'A:pasa': 'El tramo se acaba y sigues por el arcén.', 'A:frena': 'Delante hay un coche averiado y tienes que parar detrás.', fin: 'Aquí el arcén vuelve a ser para emergencias. Nadie espera que venga una moto.' } },
    ],
  },
];
