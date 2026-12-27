// escenas_derrapes.js — grupo «Camión en tijera y aceite» (TJ-01 a TJ-05 y AC-01 a AC-05).
// Cómo patinan no está escrito aquí: sale de derrapes_sim.js, que cuenta el agarre rueda a rueda. Aquí va qué hay en el suelo, qué ruedas se bloquean y qué
// hace el conductor. El dibujo (manchas, rodadas, marcas de neumático, humo) está en piezas_derrapes.js.
// Normas leídas en el texto consolidado del Reglamento General de Circulación (BOE-A-2003-23514) y en el anexo XI del de Vehículos (V-2, V-16). La TÉCNICA
// (soltar el freno, no girar encima del aceite…) no está en ningún artículo: son consejos, y la fuente va en «fuente».
// Los números de agarre, velocidad y metros son ORIENTATIVOS.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, AMARILLO = 0xd9b21c;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const enAnillo = (id, nombre, color, ruta, x) => ({ id, nombre, tipo: 'turismo', color, ruta, ...x });
const camionA = x => A({ tipo: 'camion', ...x });
const K = x => ({ id: 'K', nombre: 'Camión', tipo: 'camion', color: NARANJA, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const D = x => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: GRIS, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const emerg = (cuando, suceso) => ({ cuando, haz: 'luces', que: 'emerg', suceso });
const AUTM = { clase: 'autovia', vmax: 120, vista: 200, encuadre: 60, firme: 'mojado' };
const FT = 'Consejo: DGT y manual de camión de Georgia (EE. UU.)', FD = 'Consejo: DGT', FF = 'Física (ilustrativo)';

// ---------- TJ-03: el camión ya cruzado ----------
const CRUZADO = { id: 'K', nombre: 'Camión cruzado', tipo: 'camion', color: NARANJA, u: 62, der: 5.6, giro: 62, pliegue: 74, parado: true, averiado: true, luz: 'emerg', v16: true };
const CHOFER = { t: 0, camino: [[52, 14.4], [50, 14.6]], vel: 1.5, modelo: 1, chaleco: true };
// ---------- TJ-05: marcha atrás junto al bordillo (los giros están buscados con la misma cuenta que mueve el remolque) ----------
const SUR = 3, CALLE = { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: ['ceda', '', 'ceda', ''] };
const atras = L => L.map(([m, giro, mas]) => ({ m, giro, atras: true, v: 4, ...mas }));
const alMuelle = pasos => ({ libre: { brazo: SUR, a: 62, b: 6, sentido: 'llega', quedaParado: true, pasos: [{ m: 27, v: 25 }, { m: 7, giro: 24, v: 12, int: 'izq' }, { m: 6, giro: -24, v: 9, int: 'izq' }, ...pasos] } });
const JUNTO = [{ id: 'K1', nombre: 'Coche aparcado', tipo: 'turismo', color: VERDE, ruta: { fijo: { brazo: SUR, a: 15.5, b: 6.7, sentido: 'llega' } } }, { id: 'P', nombre: 'Ayudante', tipo: 'peaton', color: AMARILLO, ruta: { fijo: { brazo: SUR, a: 50, b: 9.2, sentido: 'sale' } } }];
// ---------- AC-03 ----------
const GAS = [{ x: 17.0, y: -5.6, giro: 72, largo: 8.5, ancho: 3.4, tipo: 'gasoil', semilla: 4 }];
// ---------- AC-04: el que pierde el aceite; ya venía goteando y ha estado parado en el paso ----------
const PIERDE = K({ u: 7.4, v: 0, vel: 26, agarre: false, gotea: { hasta: 'K:para2', der: 0.85, detras: -1.4, previo: 130, charco: 1.5 }, plan: [{ cuando: { u: 40 }, haz: 'para', u: 74, suceso: 'aUnLado' }, emerg({ parado: 'K' }, 'para2')], luz: 'emerg', v16: 'K:para2' });
const PASA = { id: 'P', nombre: 'Peatón', tipo: 'peaton', color: AMARILLO, vel: 5, camino: [[14, 2], [14, 8.4]] };
// ---------- AC-05 ----------
const CONSERVA = { id: 'K', nombre: 'Conservación', tipo: 'conservacion', color: 0xe8a20c, u: 58, der: 6.1, parado: true, averiado: true };
const TAPADO = [{ u: 6, der: 1.9, largo: 17, ancho: 3.1, tipo: 'sepiolita', semilla: 6 }];
const OBRA = [{ que: 'senal', u: -104, tipos: ['P-19'], obra: true }, { que: 'senal', u: -78, tipos: ['R-301:40'], obra: true }, { que: 'conos', pts: [[24, 4.2], [54, 4.2]], cada: 6 }];
const BARRE = [{ t: 0, camino: [[31, 5.2], [35, 5.4], [31, 5.2], [35, 5.4]], vel: 1.6, modelo: 2, chaleco: true }];

export const GRUPOS_DERRAPES = [{ id: 'derrapes', nombre: 'Camión en tijera y aceite' }];
export const ESCENAS_DERRAPES = [
  {
    id: 'TJ-01', grupo: 'derrapes', lado: 'I', ambiente: 'lluvia', corto: 'La tijera', titulo: 'Frenazo en mojado: el camión hace la tijera', via: AUTM, yo: 'A', dur: 20,
    norma: 'RGC arts. 17.1, 45, 46.1 y 54.1. La tijera es física', fuente: FT,
    variantes: [
      { n: 'Bien: afloja antes y frena recto', ok: true, cola: 4,
        actores: [camionA({ u: -120, v: 80, vel: 80, distancia: 3.5, plan: [{ cuando: { t: 1.6 }, haz: 'vel', v: 52, suceso: 'afloja' }, marca({ u: -30 }, 'recto')] }), B({ u: -20, v: 80, vel: 80, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 40, suceso: 'retiene' }] }), C({ carril: 2, u: -190, v: 100, vel: 88 })],
        textos: { inicio: 'Llueve. Llevas un camión articulado y dejas mucho sitio delante.', 'B:retiene': 'B empieza a frenar a lo lejos.', 'A:afloja': 'Levantas el pie enseguida y frenas poco, con el volante recto.', 'A:recto': 'La cabeza y el semirremolque siguen en línea.', fin: 'Con sitio delante basta con frenar suave. Un camión en mojado se para antes de que haga falta pararlo.' } },
      { n: 'Mal: frena de golpe y se cierra', ok: false, espera: 'A:tijera', cola: 5,
        actores: [camionA({ u: -120, v: 88, vel: 88, distancia: 1, atento: false, plan: [marca({ t: 0.6 }, 'cerca'), { cuando: { t: 2.6 }, haz: 'para', ya: true, dec: 4.1, suceso: 'clava' }, emerg({ t: 9 }, 'cruzado')], agarre: { bloquea: [{ desde: 'A:clava', ejes: 'motriz' }], manos: 1.1, lado: 1 } }), B({ u: -72, v: 88, vel: 88, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 50, suceso: 'retiene' }, { cuando: { t: 5 }, haz: 'vel', v: 80 }] }), C({ carril: 2, u: -205, v: 88, vel: 88, distancia: 3 })],
        textos: { inicio: 'Llueve y vas a 88, pegado al de delante.', 'B:retiene': 'B frena. Te enteras tarde.', 'A:clava': 'Frenas de golpe y se bloquean las ruedas de atrás de la cabeza.', 'A:pliega': 'El semirremolque sigue empujando por detrás y la cabeza empieza a girar.', 'A:tijera': 'Se cierra contra la caja: es la tijera. Ya no hay volante que la pare.', 'A:cruzado': 'Queda cruzado y tapa los dos carriles.', fin: 'Rueda bloqueada, rueda que se va de lado. Al notar que la cabeza gira: suelta el freno para que las ruedas vuelvan a rodar. El ABS lo evita casi siempre, pero no hace milagros.' } },
    ],
  },
  {
    id: 'TJ-02', grupo: 'derrapes', ambiente: 'lluvia', corto: 'Detrás de la tijera', titulo: 'El camión de delante hace la tijera', via: AUTM, yo: 'A', dur: 20,
    norma: 'RGC arts. 45, 46.1, 54.1 y 109.2', fuente: 'Norma y física (ilustrativo)',
    variantes: [
      { n: 'Bien: con distancia, te paras', ok: true, cola: 4,
        actores: [A({ u: -147, v: 70, vel: 70, distancia: 3, reac: 0.9, plan: [{ cuando: { tras: 'K:clava', mas: 0.9 }, haz: 'vel', v: 0, suceso: 'frena' }, emerg({ tras: 'K:pliega', mas: 0.5 }, 'avisa'), { haz: 'para', u: -20 }] }), K({ u: -70, v: 70, vel: 70, plan: [{ cuando: { t: 1.8 }, haz: 'para', ya: true, dec: 4.1, suceso: 'clava' }], agarre: { bloquea: [{ desde: 'K:clava', ejes: 'motriz' }], manos: 1.1, lado: 1 } }), B({ carril: 2, u: -235, v: 72, vel: 72, distancia: 3 })],
        textos: { inicio: 'Llueve. Vas detrás de un camión y dejas más de tres segundos.', 'K:clava': 'El camión frena de golpe.', 'A:frena': 'Frenas ya, sin esperar a ver qué hace.', 'K:pliega': 'Al camión se le va la cabeza de lado.', 'A:avisa': 'Luces de emergencia: los de atrás no ven lo que ves tú.', 'K:tijera': 'El camión se cierra del todo y sigue resbalando.', 'A:para': 'Te paras lejos del camión: te sobran metros.', fin: 'En mojado se tarda mucho más en parar. La distancia que en seco parecía exagerada es la que aquí te salva.' } },
      { n: 'Mal: pegado al camión', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -109, v: 80, vel: 80, distancia: 0.5, atento: false, plan: [marca({ t: 0.6 }, 'pegado'), { cuando: { tras: 'K:clava', mas: 1.4 }, haz: 'para', ya: true, dec: 4.1, suceso: 'tarde' }] }), K({ u: -78, v: 80, vel: 80, plan: [{ cuando: { t: 1.8 }, haz: 'para', ya: true, dec: 4.1, suceso: 'clava' }], agarre: { bloquea: [{ desde: 'K:clava', ejes: 'motriz' }], manos: 1.1, lado: 1 } })],
        textos: { inicio: 'Llueve y vas pegado al camión.', 'A:pegado': 'Desde aquí solo ves su puerta trasera.', 'K:clava': 'El camión frena de golpe.', 'A:tarde': 'Cuando te das cuenta, ya no quedan metros.', choque: 'Te metes contra la trasera.', fin: 'Pegado a un camión no ves lo que pasa delante y no te da tiempo a parar. Las dos cosas se arreglan igual: más distancia.' } },
    ],
  },
  {
    id: 'TJ-03', grupo: 'derrapes', ambiente: 'lluvia', corto: 'Camión ya cruzado', titulo: 'Detrás de la curva hay un camión cruzado', via: { ...AUTM, curva: { u0: -90, u1: 40, radio: 330, lado: 'der', vision: 95 } }, yo: 'A', dur: 24,
    norma: 'RGC arts. 45, 46.1, 109.2, 129 y 32.1 (desde el 1/10/2026)', fuente: 'Norma', gente: [CHOFER],
    variantes: [
      { n: 'Bien: se para y avisa', ok: true, cola: 6,
        actores: [A({ u: -190, v: 88, vel: 88, hueco0: 26, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 58, suceso: 'curva' }, emerg({ cerca: ['K', 96] }, 'loVe'), { haz: 'vel', v: 12 }, { cuando: { cerca: ['K', 60] }, haz: 'carril', orilla: 0.7, int: false, dur: 3 }, { haz: 'para', u: 24 }] }), CRUZADO, B({ carril: 2, u: -260, v: 80, vel: 60, hueco0: 30, plan: [{ cuando: { cerca: ['K', 96] }, haz: 'luces', que: 'emerg' }, { haz: 'vel', v: 12 }, { cuando: { cerca: ['K', 70] }, haz: 'carril', orilla: -0.6, int: false, dur: 3 }, { haz: 'para', u: 16 }] })],
        textos: { inicio: 'Llueve y viene una curva que no deja ver el final.', 'A:curva': 'Bajas a 60: a esa velocidad puedes parar en lo que alcanzas a ver.', 'A:loVe': 'Un camión cruzado. Frenas y pones las luces de emergencia para avisar a los de atrás.', 'A:para': 'Te paras lejos del camión, arrimado a tu lado, y dejas el centro libre para las ambulancias.', fin: 'Llama al 112 si aún no lo ha hecho nadie. Fuera del coche solo si puedes salir por el lado sin tráfico y quedarte detrás de la valla.' } },
      { n: 'Mal: llega sin ver', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -190, v: 118, vel: 118, reac: 1, plan: [marca({ t: 1.2 }, 'niCaso'), emerg({ cerca: ['K', 60] }, 'tarde')] }), CRUZADO],
        textos: { inicio: 'Llueve y viene una curva que no deja ver el final.', 'A:niCaso': 'Sigues a casi 120: es el límite, ¿no?', 'A:tarde': 'Camión cruzado. Frenas a fondo, pero en mojado no llega.', choque: 'Golpe contra el camión.', fin: '120 es el máximo con buen tiempo. La velocidad buena es la que te deja parar en lo que ves.' } },
      { n: 'Mal: se mete por el hueco', ok: false, espera: 'A:hueco', cola: 2,
        actores: [A({ u: -190, v: 80, vel: 80, atento: false, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 48 }, { cuando: { cerca: ['K', 104] }, haz: 'carril', der: 11.1, cede: false, dur: 3, suceso: 'hueco' }, marca({ u: 44 }, 'justo'), { cuando: { u: 88 }, haz: 'vel', v: 50 }] }), CRUZADO],
        textos: { inicio: 'Llueve y viene una curva que no deja ver el final.', 'A:hueco': 'Entre el camión y el borde queda sitio, y te metes sin parar.', 'A:justo': 'El conductor del camión acaba de bajar y anda justo ahí.', fin: 'Ese hueco es por donde sale la gente y por donde llega la ayuda. Y el camión aún puede moverse. Se para antes y se espera.' } },
    ],
  },
  {
    id: 'TJ-04', grupo: 'derrapes', ambiente: 'lluvia', cuestaBaja: true, corto: 'Coletazo del remolque', titulo: 'Se va el remolque, no la cabeza: el coletazo', via: { clase: 'convencional', vmax: 80, vista: 170, encuadre: 50, firme: 'mojado', curva: { u0: -70, u1: 110, radio: 120, lado: 'der', clot: 40 }, pendiente: { sube: -1, pct: 6 } }, yo: 'A', dur: 20,
    norma: 'RGC arts. 17.1, 45 y 46.1. El coletazo es física', fuente: FT,
    variantes: [
      { n: 'Bien: entra ya frenado', ok: true, cola: 1,
        actores: [camionA({ vacio: true, u: -150, v: 66, vel: 66, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 40, suceso: 'antes' }, marca({ u: -20 }, 'dentro'), { cuando: { u: 60 }, haz: 'vel', v: 55, suceso: 'sale' }] }), C({ sentido: -1, u: 130, v: 60, vel: 60 })],
        textos: { inicio: 'Bajada mojada con curva. Llevas el semirremolque vacío.', 'A:antes': 'Frenas en la recta y metes una marcha corta: el motor aguanta la bajada.', 'A:dentro': 'En la curva no hace falta tocar el freno.', 'A:sale': 'La cola va por donde ha ido la cabeza.', fin: 'Vacío, el semirremolque pisa poco y sus ruedas se bloquean antes. La velocidad se quita en la recta.' } },
      { n: 'Mal: frena en la curva y se va la cola', ok: false, espera: 'A:suelta', cola: 5.5,
        actores: [camionA({ vacio: true, u: -150, v: 66, vel: 66, atento: false, plan: [marca({ t: 1 }, 'niCaso'), { cuando: { u: -14 }, haz: 'frena', dec: 1.5, hasta: 46, suceso: 'clava' }, { cuando: {}, haz: 'vel', v: 40, suceso: 'suelta' }], agarre: { bloquea: [{ desde: 'A:clava', hasta: 'A:suelta', ejes: 'remolque' }], lado: -1 } }), C({ sentido: -1, u: 330, v: 55, vel: 55, alcance: 200, reac: 0.4 })],
        textos: { inicio: 'Bajada mojada con curva. Llevas el semirremolque vacío.', 'A:niCaso': 'Entras a más de 60.', 'A:clava': 'Frenas dentro de la curva y se bloquean las ruedas del semirremolque.', 'A:coletazo': 'La cola se va hacia fuera e invade el carril contrario. La cabeza sigue por su sitio.', 'A:suelta': 'Suelta el freno. Las ruedas del semirremolque vuelven a rodar y la cola regresa sola.', fin: 'En el coletazo se va el remolque y la cabina va recta: desde dentro casi no se nota, se ve por el espejo. Suelta el freno, no des volantazos y vuelve a su sitio.' } },
      { n: 'Compara: aquí se va la cabeza', ok: false, espera: 'A:tijera', cola: 4,
        actores: [camionA({ vacio: true, u: -150, v: 66, vel: 66, atento: false, plan: [marca({ t: 1 }, 'niCaso'), { cuando: { u: -14 }, haz: 'para', ya: true, dec: 1.5, suceso: 'clava' }], agarre: { bloquea: [{ desde: 'A:clava', ejes: 'motriz' }], manos: 1, lado: -1 } }), C({ sentido: -1, u: 330, v: 55, vel: 55, alcance: 200, reac: 0.4 })],
        textos: { inicio: 'La misma bajada, la misma curva y el mismo frenazo.', 'A:niCaso': 'Entras a más de 60.', 'A:clava': 'Ahora las que se bloquean son las ruedas de atrás de la cabeza.', 'A:pliega': 'Es la cabina la que gira. El remolque sigue recto y la empuja.', 'A:tijera': 'Se cierra: esto es la tijera.', fin: 'Coletazo: se va la cola. Tijera: se va la cabina, y es más rápida y casi imposible de enderezar. En las dos, lo primero es soltar el freno.' } },
    ],
  },
  {
    id: 'TJ-05', grupo: 'derrapes', lado: 'A', corto: 'Tijera marcha atrás', titulo: 'Marcha atrás con el articulado: cuándo se cierra', yo: 'A', cruce: CALLE,
    norma: 'RGC arts. 80.2, 81 y 109.2. La técnica es un consejo', fuente: 'Norma y consejo (manual de Georgia, EE. UU.)',
    variantes: [
      { n: 'Bien: la cabina sigue a la caja', ok: true,
        actores: [camionA({ v0: 25, ruta: alMuelle(atras([[2.75, 17, { mira: true, suceso: 'mete' }], [2.75, 1, { suceso: 'sigue' }], [2.5, 0], [3, -18, { suceso: 'recto' }]])) }), ...JUNTO],
        textos: { inicio: 'La caja ha quedado bien arrimada, pero la cabina no. Hay que recular un poco para ponerlo todo en línea.', 'A:mete': 'Marcha atrás muy despacio, con alguien fuera que avisa.', 'A:sigue': 'La cabina se pone detrás de la caja y la sigue. El ángulo no crece: baja.', 'A:recto': 'Endereza al final, sin prisa.', fin: 'Marcha atrás se empuja la caja por un solo punto: si se tuerce, se tuerce cada vez más. Giros pequeños y pronto.' } },
      { n: 'Bien: se tuerce, para y estira', ok: true,
        actores: [camionA({ v0: 25, ruta: alMuelle([...atras([[3, -12, { mira: true, suceso: 'tuerce' }]]), { m: 5, giro: 11, v: 7, pausa: 1.6, suceso: 'estira' }, { m: 3, giro: -1, v: 7 }, ...atras([[5, 14, { mira: true, suceso: 'otra' }], [4, -12, { suceso: 'recto' }]])]) }), ...JUNTO],
        textos: { inicio: 'La caja ha quedado bien arrimada, pero la cabina no. Hay que recular un poco para ponerlo todo en línea.', 'A:tuerce': 'Gira al lado que no es y el ángulo crece.', 'A:estira': 'Lo ve por el espejo, para y va hacia delante: así la caja se estira sola.', 'A:otra': 'Con el conjunto casi recto, vuelve a empezar.', 'A:recto': 'Ahora sí.', fin: 'Pararse e ir hacia delante no es hacerlo mal: es lo que se hace en cuanto el ángulo crece y girar ya no lo corrige.' } },
      { n: 'Mal: sigue girando y se cierra', ok: false, muestra: 'A:tijera',
        actores: [camionA({ v0: 25, ruta: alMuelle(atras([[3, -12, { mira: true, suceso: 'tuerce' }], [2.75, -21, { v: 3, suceso: 'insiste' }], [0.25, -1, { v: 2, suceso: 'tijera' }]])) }), JUNTO[0]],
        textos: { inicio: 'La caja ha quedado bien arrimada, pero la cabina no. Hay que recular un poco para ponerlo todo en línea.', 'A:tuerce': 'Gira al lado que no es y el ángulo crece.', 'A:insiste': 'En vez de parar, gira más. La caja ya se sube a la acera.', 'A:tijera': 'La cabina casi toca la caja: tijera.', fin: 'Pasado cierto ángulo, girar a tope ya no endereza. Cerca de 90 grados la cabina golpea la caja y se rompen mangueras y chapa.' } },
    ],
  },
  {
    id: 'AC-01', grupo: 'derrapes', corto: 'Aceite en la curva', titulo: 'Una mancha de aceite en plena curva', via: { clase: 'convencional', vmax: 90, vista: 130, encuadre: 34, curva: { u0: -50, u1: 90, radio: 75, lado: 'der', clot: 36 } }, yo: 'A', dur: 18,
    norma: 'RGC arts. 17.1, 45 y 46.1. La técnica es un consejo', fuente: FD, derrame: [{ u: 4, der: 1.8, largo: 15, ancho: 3.3, semilla: 3 }],
    variantes: [
      { n: 'Bien: la ve y afloja antes', ok: true, cola: 1.5,
        actores: [A({ u: -112, v: 62, vel: 62, plan: [{ cuando: { t: 0.8 }, haz: 'vel', v: 28, suceso: 'brillo' }, marca({ u: -6 }, 'encima'), { cuando: { u: 30 }, haz: 'vel', v: 55, suceso: 'pasada' }] }), C({ sentido: -1, u: 120, v: 55, vel: 55 })],
        textos: { inicio: 'Carretera seca, curva a la derecha.', 'A:brillo': 'Algo oscuro brilla con colores en tu carril. Frenas ahora, en lo seco.', 'A:encima': 'Encima: ni freno, ni gas, ni volantazos. El volante, quieto en la curva.', 'A:pasada': 'Las ruedas siguen sucias unos metros. Después aceleras con suavidad.', fin: 'El aceite no se frena encima: se frena antes. A menos velocidad, la curva pide menos agarre y el poco que hay basta.' } },
      { n: 'Mal: llega deprisa y sigue recto', ok: false, espera: 'A:fueraDelCarril', cola: 3,
        actores: [A({ u: -112, v: 66, vel: 66, atento: false, plan: [marca({ t: 1 }, 'niCaso')] }), C({ sentido: -1, u: 168, v: 55, vel: 55 })],
        textos: { inicio: 'Carretera seca, curva a la derecha.', 'A:niCaso': 'Hay algo oscuro en el suelo, pero no aflojas.', 'A:patina': 'Las ruedas de delante resbalan. Giras más y el coche sigue recto.', 'A:fueraDelCarril': 'Te vas al carril contrario.', choque: 'C venía de frente.', fin: 'Se llama subviraje: el morro no entra en la curva. Girar más no ayuda; hay que soltar el gas y abrir un poco el volante hasta que agarre.' } },
      { n: 'Mal: frena encima', ok: false, espera: 'A:frenaAceite', cola: 3,
        actores: [A({ u: -112, v: 62, vel: 62, atento: false, plan: [marca({ t: 1 }, 'niCaso'), { cuando: { u: -5 }, haz: 'frena', dec: 7, hasta: 22, suceso: 'frenaAceite' }] }), C({ sentido: -1, u: 250, v: 50, vel: 50 })],
        textos: { inicio: 'Carretera seca, curva a la derecha.', 'A:niCaso': 'Hay algo oscuro en el suelo, pero no aflojas.', 'A:frenaAceite': 'Lo pisas, te asustas y frenas a fondo.', 'A:patina': 'El coche apenas frena y tampoco gira: el poco agarre que hay se lo lleva el freno.', fin: 'Ni el ABS puede frenar donde no hay agarre. Evita que se bloqueen las ruedas, pero el aceite sigue siendo aceite.' } },
    ],
  },
  {
    id: 'AC-02', grupo: 'derrapes', corto: 'Moto y aceite', titulo: 'La moto y la mancha en la curva', via: { clase: 'convencional', vmax: 90, vista: 120, encuadre: 30, curva: { u0: -40, u1: 80, radio: 70, lado: 'izq', clot: 34 }, obstaculos: [{ tipo: 'arbol', u: 20, lado: 1, fuera: 16, id: 'arbol' }] }, yo: 'A', dur: 18,
    norma: 'RGC arts. 17.1, 45 y 46.1. La técnica es un consejo', fuente: FD, derrame: [{ u: 6, der: 1.7, largo: 8, ancho: 2, semilla: 8 }],
    variantes: [
      { n: 'Bien: frena recta y la rodea', ok: true, cola: 1.5,
        actores: [A({ tipo: 'moto', u: -104, v: 60, vel: 60, plan: [{ cuando: { t: 0.8 }, haz: 'vel', v: 34, suceso: 'brillo' }, { cuando: { u: -46 }, haz: 'carril', orilla: 1.25, int: false, dur: 2.4, suceso: 'rodea' }, { cuando: { u: 14 }, haz: 'carril', orilla: 0, int: false, dur: 2.6, suceso: 'pasada' }, { haz: 'vel', v: 55 }] })],
        textos: { inicio: 'Vas en moto y viene una curva a la izquierda.', 'A:brillo': 'Miras lejos y ves el brillo. Frenas aquí, con la moto derecha.', 'A:rodea': 'Sin salirte del carril, eliges pasar por donde está limpio.', 'A:pasada': 'Pasada la mancha, vuelves a tu sitio y das gas poco a poco.', fin: 'En moto el agarre lo es todo. Se mira lejos, se frena antes de inclinar y se pasa por lo limpio.' } },
      { n: 'Mal: la pisa inclinado', ok: false, espera: 'A:saleVia', cola: 5,
        actores: [A({ tipo: 'moto', u: -104, v: 56, vel: 56, atento: false, saleVia: { u: 3, lado: 'der' }, pierde: 'caida', plan: [marca({ t: 1 }, 'niCaso'), marca({ u: -14 }, 'inclina')] })],
        textos: { inicio: 'Vas en moto y viene una curva a la izquierda.', 'A:niCaso': 'Miras justo delante de la rueda y no ves la mancha.', 'A:inclina': 'Te inclinas en la curva.', 'A:saleVia': 'La rueda pisa el aceite y se va. No da tiempo a nada.', choque: 'La moto resbala por un lado y tú por otro.', fin: 'Inclinada, la moto necesita todo el agarre para girar. Sobre aceite no lo hay. A las motos esto les pasa donde un coche solo resbala un poco.' } },
    ],
  },
  {
    id: 'AC-03', grupo: 'derrapes', ambiente: 'lluvia', corto: 'Gasóleo en la glorieta', titulo: 'Gasóleo en una glorieta y empieza a llover', glorieta: { carriles: 2 }, yo: 'A', mojado: true, derrame: GAS,
    norma: 'RGC arts. 14.1, 17.1, 45 y 46.1. La técnica es un consejo', fuente: FD,
    variantes: [
      { n: 'Bien: despacio y sin tocar nada', ok: true,
        actores: [enAnillo('A', 'A (tú)', AZUL, { entra: 3, cEnt: 1, anillo: 1, salidas: 2 }, { s0: 24, v0: 38, vel: { llega: 30, anillo: 18, sale: 40 } }), enAnillo('B', 'B', ROJO, { entra: 0, cEnt: 1, anillo: 1, salidas: 2 }, { s0: 44, v0: 18, vel: { llega: 20 } })],
        textos: { inicio: 'Hay una gasolinera cerca y acaban de caer las primeras gotas.', 'A:entra': 'Entras a menos de 20. En la glorieta, los camiones con el depósito muy lleno derraman gasóleo al girar.', 'A:pisaAceite': 'Colores en el suelo mojado: gasóleo. Ni freno ni gas mientras pasas.', 'A:recupera': 'Las ruedas ya agarran.', fin: 'Las primeras gotas son las peores: levantan la grasa y todavía no la arrastran. Junto a gasolineras y en glorietas, más despacio.' } },
      { n: 'Mal: a la velocidad de siempre', ok: false, muestra: 'A:fueraDelCarril',
        actores: [enAnillo('A', 'A (tú)', AZUL, { entra: 3, cEnt: 1, anillo: 1, salidas: 2 }, { s0: 24, v0: 40, vel: { llega: 40, anillo: 33, sale: 40 } }), enAnillo('B', 'B', ROJO, { entra: 0, cEnt: 1, anillo: 1, salidas: 2 }, { s0: 40, v0: 18, vel: { llega: 20 } })],
        textos: { inicio: 'Hay una gasolinera cerca y acaban de caer las primeras gotas.', 'A:entra': 'Entras como cualquier día seco.', 'A:pisaAceite': 'Pisas gasóleo mojado.', 'A:patina': 'El volante gira, pero el coche no.', 'A:fueraDelCarril': 'El coche se abre y se sale de su carril.', fin: 'A más de 30 la glorieta pide un agarre que el gasóleo no da. En seco no te habrías enterado.' } },
    ],
  },
  {
    id: 'AC-04', grupo: 'derrapes', corto: 'El rastro del camión', titulo: 'Un camión va perdiendo aceite', via: { clase: 'calle', carriles: 2, vmax: 50, vista: 80, encuadre: 34, pasos: [14] }, yo: 'A', dur: 26,
    norma: 'RGC arts. 5.1, 45, 46.1, 65.1 y 130', fuente: 'Norma y física (ilustrativo)',
    variantes: [
      { n: 'Bien: ve el rastro y frena antes', ok: true, cola: 3,
        actores: [PIERDE,
          PASA, { id: 'Q', nombre: 'Peatón', tipo: 'peaton', color: VERDE, vel: 4.6, camino: [[14.6, 8.6], [14.6, -8.4]], cuando: { cerca: ['A', 38] } },
          A({ u: -178, v: 46, vel: 46, plan: [{ cuando: { t: 3 }, haz: 'vel', v: 34, suceso: 'rastro' }, { cuando: { u: -62 }, haz: 'carril', orilla: -0.5, int: false, dur: 2.5, suceso: 'aparta' }, { cuando: { u: -40 }, haz: 'para', u: -3 }] })],
        textos: { inicio: 'Un camión con las luces de emergencia va soltando aceite. Vas detrás, lejos.', 'A:rastro': 'Ves gotas que brillan en tu carril y levantas el pie.', 'A:aparta': 'Pasas a un lado de la línea de gotas, sin salirte del carril.', 'Q:cruza': 'Va a cruzar un peatón. Ya vas despacio.', 'A:para': 'Te paras antes del paso, con sitio.', fin: 'Donde se ha parado un camión que pierde aceite hay un charco. Y suele ser justo donde tienes que frenar: semáforos y pasos de peatones.' } },
      { n: 'Mal: frena encima del charco', ok: false, espera: 'A:sobrePaso', cola: 4,
        actores: [PIERDE,
          PASA, { id: 'Q', nombre: 'Peatón', tipo: 'peaton', color: VERDE, vel: 4.6, camino: [[14.6, 8.6], [14.6, 7]], cuando: { cerca: ['A', 30] } },
          A({ u: -190, v: 50, vel: 50, atento: false, plan: [marca({ t: 3 }, 'niCaso'), { cuando: { u: -7 }, haz: 'para', ya: true, dec: 7.2, suceso: 'frena' }, marca({ u: 9 }, 'sobrePaso')] })],
        textos: { inicio: 'Un camión con las luces de emergencia va soltando aceite. Vas detrás, lejos.', 'A:niCaso': 'Ves el rastro, pero no le das importancia.', 'Q:cruza': 'Va a cruzar un peatón.', 'A:frena': 'Frenas donde frenarías siempre: justo encima del charco.', 'A:sobrePaso': 'El coche no se para y se mete en el paso.', fin: 'En seco habrías parado de sobra. Un rastro de aceite cambia la distancia que necesitas: se frena antes y fuera de la mancha.' } },
    ],
  },
  {
    id: 'AC-05', grupo: 'derrapes', corto: 'Derrame señalizado', titulo: 'Derrame señalizado, y si el aceite es tuyo', via: { clase: 'convencional', vmax: 90, vista: 140, encuadre: 40, curva: { u0: -40, u1: 70, radio: 95, lado: 'izq', clot: 30 } }, yo: 'A', dur: 22,
    norma: 'RGC arts. 5.1, 5.3, 46.1, 130, 133.1 y 142; anexo I; RGV anexo XI (V-2 y V-16)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: baja a lo que dice la señal', ok: true, cola: 1.5, derrame: TAPADO, vial: OBRA, gente: BARRE,
        actores: [A({ u: -138, v: 70, vel: 70, plan: [{ cuando: { t: 0.6 }, haz: 'vel', v: 38, suceso: 'senal' }, marca({ u: -4 }, 'arena'), { cuando: { u: 62 }, haz: 'vel', v: 65, suceso: 'pasado' }] }), CONSERVA],
        textos: { inicio: 'Señales amarillas: pavimento deslizante y 40.', 'A:senal': 'Fondo amarillo, señal de obra. Frenas antes de llegar.', 'A:arena': 'Han echado un polvo que chupa el aceite. Agarra más que el aceite, pero menos que el asfalto: suave.', 'A:pasado': 'Dejas atrás a los operarios y recuperas la velocidad poco a poco.', fin: 'El polvo se llama sepiolita. Mientras esté ahí y esté la señal, manda el límite de obra.' } },
      { n: 'Mal: pasa como si no estuviera', ok: false, espera: 'A:fueraDelCarril', cola: 1.5, derrame: TAPADO, vial: OBRA, gente: BARRE,
        actores: [A({ u: -138, v: 78, vel: 78, atento: false, exceso: true, plan: [marca({ t: 1 }, 'niCaso'), marca({ u: 58 }, 'junto')] }), CONSERVA],
        textos: { inicio: 'Señales amarillas: pavimento deslizante y 40.', 'A:niCaso': 'Pasas a casi 80: «si ya lo han tapado».', 'A:patina': 'El polvo rueda bajo las ruedas y el coche se abre.', 'A:fueraDelCarril': 'La trasera se va, el coche se cruza y acabas en el carril contrario.', fin: 'Tapado no es limpio. Y al lado hay gente trabajando a pie.' } },
      { n: 'Bien: el que pierde aceite eres tú', ok: true, cola: 4,
        actores: [A({ u: -96, v: 60, vel: 60, gotea: { desde: 'A:testigo', hasta: 'A:fueraDeAqui', der: 0.1, detras: -0.6, r: 0.13 }, plan: [marca({ t: 0.8 }, 'testigo'), { cuando: { t: 2.2 }, haz: 'carril', a: 'arcen', dur: 3.2, suceso: 'orilla' }, { haz: 'para', ya: true, dec: 2.4 }, emerg({ parado: 'A' }, 'avisa')], v16: 'A:avisa' })],
        textos: { inicio: 'Se enciende el testigo rojo del aceite.', 'A:testigo': 'Vas dejando un rastro detrás. Cuanto más sigas, más carretera ensucias.', 'A:orilla': 'Intermitente y al arcén derecho, sin frenazos.', 'A:avisa': 'Luces de emergencia y V-16 en el techo.', fin: 'Sal por el lado sin tráfico y ponte fuera de la carretera. Llama al 112 y di que hay aceite en el suelo: quien lo tira tiene que avisar y hacer que se quite.' } },
    ],
  },
];
