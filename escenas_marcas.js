// escenas_marcas.js — «Marcas del suelo»: diez escenas de lo que manda la pintura (MV-01 a MV-10). Catálogo de marcas viales del anexo I del Reglamento
// General de Circulación y artículos 74, 78, 91, 94, 142 y 147. La frase que sostiene cada escena, en normas.md (carpeta del ayudante).
// Sin repetir B-10 (zona de bicis), S-09 (cruce atascado con semáforo), GI-09 (carril equivocado), AD-06, CA-02 ni CA-08. Lo que se pinta de más, en
// piezas_marcas.js. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, MORADO = 0x8a5fc7, NEGRO = 0x2b2e33;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3, NOR = 'Norma';
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const otro = (id, color, nombre = id, tipo = 'turismo') => (ruta, x = {}) => ({ id, nombre, tipo, color, ruta, ...x });
const B = otro('B', ROJO), C = otro('C', VERDE), D = otro('D', NARANJA);
const enLinea = (id, a, color = GRIS) => ({ id, nombre: 'Coche aparcado', tipo: 'turismo', color, ruta: { fijo: { brazo: SUR, a, b: 6.35, sentido: 'llega' } } });
const Av = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x }), Bv = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x }), Cv = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const CEDA_EO = ['ceda', '', 'ceda', ''], v = (llega, x = {}) => ({ llega, cruza: llega, sale: llega, ...x });
const flechas = (izq, der, as = [13, 34], x = {}) => as.flatMap(a => [{ que: 'flecha', en: [a, 1.75], mov: izq, ...x }, { que: 'flecha', en: [a, 5.25], mov: der, ...x }]);

// Raqueta: carril que sale por la derecha, da la vuelta y llega de frente a la carretera (metros del plano; brazo 0 = este)
const arco = (cx, cy, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const h = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [+(cx + r * Math.sin(h)).toFixed(2), +(cy - r * Math.cos(h)).toFixed(2)]; });      // de rumbo a0 a rumbo a1, girando a la izquierda
const RAQ = [[-38, -2.1], [-27, -1.95], ...arco(-3.2, -9.5, 6.5, -33, 90), [3.3, -4.2]];

export const GRUPOS_MARCAS = [{ id: 'marcas', nombre: 'Marcas del suelo' }];
export const ESCENAS_MARCAS = [
  {
    id: 'MV-01', grupo: 'marcas', corto: 'Raqueta', titulo: 'Cambiar de sentido por una raqueta', yo: 'A', urbana: false, limite: 60, dur: 28,
    cruce: { forma: 'T', falta: SUR, carriles: 1, senal: ['', 'ceda', '', ''], flechas: false },
    norma: 'RGC arts. 78.1 y 79.1; señal S-22', fuente: NOR, senales: [{ tipo: 'S-22', q: OESTE, d: 52 }],
    pintadas: [{ que: 'camino', brazo: 0, pts: RAQ, ancho: 4.2 }, { que: 'linea', brazo: 0, pts: [[1.5, -4.6], [5.1, -4.6]], alto: 0.18, ancho: 0.4, trazo: [0.8, 0.4] }],
    variantes: [
      { n: 'Bien: sale por la derecha y cruza', ok: true,
        actores: [A({ traza: [[[-100, -1.75], [-31.15, -1.75], [-28.48, -2.01], [-25.9, -2.77], [-23.5, -4.01], ...arco(-3.2, -9.5, 6.5, -33, 90), ...arco(-2.2, -3.75, 5.5, 90, 180), [-90, 1.75]]], radio: 5, avisa: [[90, 131, 146, 'der'], [162, 176, 188, 'izq']] }, { s0: 78, v0: 55, vel: v(60, { giro: 18 }), ordenes: [{ en: 38, v: 27 }, { en: 96, v: 21 }, { en: 128, v: 55 }], cede: false, atento: false, mira: false, paraEn: [{ s: 173.5, hasta: 16 }], avisos: [{ t: 4, suceso: 'sale' }, { t: 9.5, suceso: 'espera' }, { t: 16.6, suceso: 'cruza' }] }), B({ entra: ESTE }, { dLin: 190, vel: v(60) }), C({ entra: OESTE }, { dLin: 215, vel: v(60) })],
        textos: { inicio: 'A se ha equivocado de camino y quiere volver. Hay una raqueta: un carril que sale por la derecha y da la vuelta.', 'A:sale': 'A sale por la derecha, por el carril de la raqueta.', 'A:espera': 'Da la vuelta y se detiene fuera de la carretera, de frente a ella. Espera a que pasen los dos sentidos.', 'A:cruza': 'Sin nadie, cruza y se incorpora hacia el otro lado.', fin: 'Se cambia de sentido en un sitio adecuado, estorbando lo menos posible.' } },
      { n: 'Mal: da la vuelta en la carretera', ok: false,
        actores: [A({ traza: [[[-100, -1.75], [0.5, -1.75], [0.5, 1.9], [-90, 1.9]]], radio: 1.8, int: 'izq' }, { v0: 60, vel: v(60, { giro: 14 }), ordenes: [{ en: 50, v: 25 }], cede: false, atento: false, mira: false }), B({ entra: ESTE }, { dLin: 132, vel: v(60), reac: 1.4 })],
        textos: { inicio: 'A se ha equivocado de camino y quiere volver. Hay una raqueta: un carril que sale por la derecha y da la vuelta.', 'A:gira': 'A no la usa: frena en su carril y gira allí mismo.', choque: 'Golpe. De frente venía B.', fin: 'La maniobra corta los dos carriles. La raqueta permite esperar fuera de la calzada.' } },
    ],
  },
  {
    id: 'MV-02', grupo: 'marcas', corto: 'Cebreado', titulo: 'La zona rayada del suelo no se pisa, tampoco para llegar antes a tu carril', yo: 'A',
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, senal: CEDA_EO, flechas: false },
    norma: 'RGC anexo I, marcas viales M-7.1 y M-7.2; art. 74.2', fuente: NOR,
    pintadas: [...flechas(['izq'], ['recto', 'der'], [12, 23]), { que: 'zona', pts: [[43, 3.35], [43, 3.65], [99, 3.65], [99, 3.35]], color: 'asfalto' }, { que: 'cebreado', pts: [[43, 0.25], [43, 3.35], [80, 3.35], [97, 0.25]], giro: 55 }],
    variantes: [
      { n: 'Bien: rodea el cebreado', ok: true,
        actores: [A({ entra: SUR, gira: 'izq', cEnt: 0, lat: [[41, 3.5], [14, 0]] }, { dLin: 106 }), C({ entra: SUR, gira: 'izq', cEnt: 0, lat: [[41, 3.5], [14, 0]] }, { dLin: 84 }), B({ entra: NORTE, cEnt: 0 }, { dLin: 92 })],
        textos: { inicio: 'A y C van a girar a la izquierda. El carril para girar empieza después de una zona rayada en blanco.', 'C:desvia': 'La zona rayada se acaba y empieza el carril de giro: C se mete en él.', 'A:desvia': 'A hace lo mismo, por el mismo sitio.', 'A:gira': 'Ceden al que viene de frente y giran.', fin: 'En el cebreado no se entra. Separa los sentidos y protege a quien espera para girar.' } },
      { n: 'Mal: lo atraviesa para adelantarse', ok: false,
        actores: [A({ entra: SUR, gira: 'izq', cEnt: 0, lat: [[82, 3.5], [66, 0]] }, { dLin: 96, v0: 30, vel: { llega: 34, linea: 34 }, mira: false, atento: false, ignora: ['C'] }), C({ entra: SUR, gira: 'izq', cEnt: 0, lat: [[41, 3.5], [14, 0]] }, { dLin: 78, vel: { llega: 25 }, mira: false, atento: false })],
        textos: { inicio: 'A y C van a girar a la izquierda. El carril para girar empieza después de una zona rayada en blanco.', 'A:desvia': 'A tiene prisa: pisa el cebreado y adelanta a C por encima.', 'C:desvia': 'C se mete en el carril de giro donde empieza.', choque: 'Golpe. Por el cebreado no podía venir nadie.', fin: 'Quien se mete bien no espera a nadie por la zona rayada.' } },
    ],
  },
  {
    id: 'MV-03', grupo: 'marcas', corto: 'Flecha solo izquierda', titulo: 'Quieres seguir recto y la flecha de tu carril solo deja girar a la izquierda', yo: 'A',
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, senal: CEDA_EO, flechas: false },
    norma: 'RGC anexo I, marca vial M-5.2; art. 74.1', fuente: NOR,
    pintadas: [...flechas(['izq'], ['recto', 'der']), ...flechas(['izq'], ['recto', 'der'], [13, 34], { brazo: NORTE }), ...[SUR, NORTE].map(brazo => ({ que: 'linea', brazo, pts: [[9, 3.5], [42, 3.5]] }))],
    variantes: [
      { n: 'Bien: gira y corrige después', ok: true,
        actores: [A({ entra: SUR, gira: 'izq', cEnt: 0 }, { dLin: 58, avisos: [{ t: 1.8, suceso: 'mira' }] }), B({ entra: SUR, cEnt: 1 }, { dLin: 56 }), C({ entra: NORTE, cEnt: 1 }, { dLin: 70 })],
        textos: { inicio: 'A quiere seguir recto, pero va por el carril izquierdo y su flecha solo señala a la izquierda.', 'A:mira': 'La línea ya es continua y al lado va B: no puede cambiarse de carril.', 'A:gira': 'A gira a la izquierda, como manda su flecha, después de ceder a C.', fin: 'La flecha obliga a quien está en ese carril. Te has equivocado: gira, y ya darás la vuelta más adelante.' } },
      { n: 'Mal: sigue recto desde ahí', ok: false,
        actores: [A({ entra: SUR, cEnt: 0 }, { dLin: 71, atento: false, avisos: [{ t: 3.4, suceso: 'sigue' }] }), B({ entra: SUR, cEnt: 1 }, { dLin: 88 }), C({ entra: NORTE, gira: 'izq', cEnt: 0 }, { dLin: 56, ignora: ['A', 'B'], atento: false })],
        textos: { inicio: 'A quiere seguir recto, pero va por el carril izquierdo y su flecha solo señala a la izquierda.', 'A:sigue': 'A no hace caso y sigue recto.', choque: 'Golpe. C contaba con que A giraría, como decía su flecha.', fin: 'Los demás leen tu carril para saber qué vas a hacer. Si no cumples la flecha, los engañas.' } },
    ],
  },
  {
    id: 'MV-04', grupo: 'marcas', corto: 'Flechas de retorno', titulo: 'Flechas curvas en el suelo: vuelve a tu carril', yo: 'A', dur: 20,
    via: { clase: 'convencional', vmax: 90, vista: 215, encuadre: 70, linea: [[-14, 'discontinua'], [9999, 'continua']], senalAdelantar: false },
    norma: 'RGC anexo I, marcas viales M-5.5 y M-2.2', fuente: NOR,
    variantes: [
      { n: 'Bien: ya no empieza a adelantar', ok: true, cola: 3,
        actores: [Av({ u: -128, v: 52, vel: 52, plan: [{ cuando: { t: 1.2 }, haz: 'luces', que: null, suceso: 'piensa' }, marca({ u: -52 }, 'flechas'), marca({ u: -6 }, 'continua')] }), Bv({ tipo: 'furgo', color: BLANCO, nombre: 'Furgoneta', u: -104, vel: 50 }), Cv({ sentido: -1, u: 160, vel: 88 })],
        textos: { inicio: 'A va detrás de una furgoneta lenta. La línea todavía es discontinua, pero hay flechas curvas pintadas.', 'A:piensa': 'A piensa en adelantar y mira el suelo.', 'A:flechas': 'Las flechas avisan de que la línea continua está muy cerca. No empieza.', 'A:continua': 'Aquí ya es continua. Detrás de la furgoneta, y sin prisa.', fin: 'Las flechas de retorno dicen: no empieces a adelantar. Y si ya estabas adelantando, termina cuanto antes.' } },
      { n: 'Mal: sale a adelantar entre las flechas', ok: false, espera: 'C:deFrente',
        actores: [Av({ u: -128, v: 52, vel: 80, plan: [{ cuando: { u: -62 }, haz: 'adelanta', a: 'B', vel: 72, mira: { linea: false, frente: false, vision: false }, desiste: false, avisa: 0.8 }], avisos: [{ t: 7.2, suceso: 'tarde' }] }), Bv({ tipo: 'furgo', color: BLANCO, nombre: 'Furgoneta', u: -104, vel: 50 }), Cv({ sentido: -1, u: 388, vel: 88 })],
        textos: { inicio: 'A va detrás de una furgoneta lenta. La línea todavía es discontinua, pero hay flechas curvas pintadas.', 'A:saleAdelantar': 'A ve la discontinua, no mira las flechas y sale.', 'A:tarde': 'La línea ya es continua y sigue en el carril contrario.', 'C:deFrente': 'De frente llega C, que tiene que frenar.', fin: 'Las flechas estaban para eso: no había sitio para acabar.' } },
    ],
  },
  {
    id: 'MV-05', grupo: 'marcas', corto: 'Conos sobre la continua', titulo: 'Los conos y el operario te mandan cruzar la línea continua', yo: 'A', dur: 26,
    via: { clase: 'convencional', vmax: 60, vista: 110, encuadre: 46, linea: [[9999, 'continua']], obra: { u0: -12, u1: 26, lado: 1, trans: 15 }, senalAdelantar: false },
    norma: 'RGC arts. 133.1.b, 141.4, 142.1 y 60.5; anexo I, 3.1.1.4.º', fuente: NOR,
    pintadas: [{ que: 'operario', en: [-33, 4.7], mira: 0, cara: [[0, 'stop'], [8.5, 'paso']] }, { que: 'operario', s: -1, en: [47, 4.7], mira: 0, cara: [[0, 'paso'], [5, 'stop']] }],
    variantes: [
      { n: 'Bien: espera el paso y sigue los conos', ok: true,
        actores: [Av({ u: -112, vel: 45, cede: false, plan: [{ haz: 'para', u: -36, hasta: { t: 9.4 }, suceso: 'llega' }, { haz: 'vel', v: 26 }, marca({ u: -16 }, 'cruza'), { cuando: { u: 42 }, haz: 'vel', v: 45 }] }), Cv({ sentido: -1, u: 60, vel: 45, cede: false })],
        textos: { inicio: 'Obras en el carril de A. Los conos llevan hacia el otro carril y en el suelo la línea es continua.', 'A:para': 'El operario enseña la señal de stop: A espera mientras pasa C.', 'A:cruza': 'Ahora le da paso. A sigue los conos y cruza la línea continua.', fin: 'La señalización de obra va por delante de las marcas del suelo. Se cruza porque lo mandan los conos y el operario.' } },
      { n: 'Mal: «es continua, no puedo pasar»', ok: false, espera: 'D:cola',
        actores: [Av({ u: -112, vel: 45, cede: false, plan: [{ haz: 'para', u: -36, suceso: 'llega' }, marca({ t: 11.5 }, 'duda')] }), { ...Bv({ u: -168, vel: 45, cede: false, plan: [marca({ t: 16 }, 'cola')] }), id: 'D', nombre: 'D', color: NARANJA }, Cv({ sentido: -1, u: 60, vel: 45, cede: false })],
        textos: { inicio: 'Obras en el carril de A. Los conos llevan hacia el otro carril y en el suelo la línea es continua.', 'A:para': 'El operario enseña la señal de stop: A espera mientras pasa C.', 'A:duda': 'Le dan paso, pero A ve la línea continua y no se atreve.', 'D:cola': 'Detrás espera D y el operario insiste.', fin: 'La línea sigue pintada, pero ahora no manda. Hay que obedecer al operario y seguir los conos.' } },
    ],
  },
  {
    id: 'MV-06', grupo: 'marcas', corto: 'Cuadrícula amarilla', titulo: 'Cuadrícula amarilla: si no vas a poder salir, no entres', yo: 'A', dur: 20,
    cruce: { forma: 'T', falta: OESTE, carriles: 1, senal: ['ceda', '', '', ''], flechas: false },
    norma: 'RGC anexo I, marca vial M-7.10; art. 59.1', fuente: NOR,
    pintadas: [{ que: 'cuadricula', pts: [[-3.3, 0.2], [3.3, 0.2], [3.3, 3.3], [-3.3, 3.3]], paso: 1.2 }, { que: 'cuadricula', pts: [[-3.3, -3.3], [3.3, -3.3], [3.3, -0.2], [-3.3, -0.2]], paso: 1.2 }],
    variantes: [
      { n: 'Bien: deja libre la cuadrícula', ok: true,
        actores: [A({ entra: SUR }, { dLin: 36, deja: ['B'] }), B({ entra: ESTE, gira: 'izq' }, { dLin: 26, ignora: ['A', 'K1'], paraEn: [{ dLin: 2.6, hasta: 8.6 }] }), { ...otro('K1', GRIS, 'Cola')({ entra: SUR }, { dLin: -11.2, v0: 0, paraEn: [{ dLin: -11.2, hasta: 13 }] }) }, { ...otro('K2', BLANCO, 'Cola', 'furgo')({ entra: SUR }, { dLin: -18.2, v0: 0, paraEn: [{ dLin: -18.2, hasta: 12 }] }) }],
        textos: { inicio: 'A tiene preferencia, pero delante hay una cola parada. En el cruce, el suelo lleva una cuadrícula amarilla.', 'A:noEntra': 'Si entra, se queda parado encima. A espera antes de la cuadrícula.', 'B:gira': 'B puede salir de su calle sin estorbo.', 'A:entra': 'La cola avanza y ya cabe al otro lado: ahora sí.', fin: 'En la cuadrícula no se entra si vas a quedarte parado dentro, aunque tengas preferencia o el semáforo en verde.' } },
      { n: 'Mal: se queda parado encima', ok: false, espera: 'A:bloquea',
        actores: [A({ entra: SUR }, { dLin: 36, bloquea: true }), B({ entra: ESTE, gira: 'izq' }, { dLin: 40, avisos: [{ t: 11.5, suceso: 'atrapado' }] }), { ...otro('K1', GRIS, 'Cola')({ entra: SUR }, { dLin: -11.2, v0: 0, paraEn: [{ dLin: -11.2, hasta: 30 }] }) }, { ...otro('K2', BLANCO, 'Cola', 'furgo')({ entra: SUR }, { dLin: -18.2, v0: 0, paraEn: [{ dLin: -18.2, hasta: 30 }] }) }],
        textos: { inicio: 'A tiene preferencia, pero delante hay una cola parada. En el cruce, el suelo lleva una cuadrícula amarilla.', 'A:bloquea': 'A avanza detrás de la cola y se queda parado encima de la cuadrícula.', 'B:atrapado': 'B no puede salir: A le tapa el camino.', fin: 'Un solo coche ahí deja cerrada la calle de al lado.' } },
    ],
  },
  {
    id: 'MV-07', grupo: 'marcas', corto: 'Zona para motos', titulo: 'Semáforo en rojo y una zona adelantada con una moto pintada', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, avanza: [SUR], avanzaMotos: true, semaforo: { ciclo: [{ dur: 14, verde: [ESTE, OESTE] }, { dur: 26, verde: [NORTE, SUR] }] } },
    norma: 'RGC anexo I, marcas viales, zona adelantada para motos (avanza-moto) y M-4.1', fuente: NOR,
    pintadas: [{ que: 'dibujo', t: 'moto', en: [8, 1.75], ancho: 1.7, alto: 1.9 }],
    variantes: [
      { n: 'Bien: A para en la primera línea', ok: true,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 26 }), otro('M', NEGRO, 'Moto', 'moto')({ entra: SUR, bEnt: 1.75, lat: [[10, 1.45], [4, 1.45], [0.6, 0.3]], intLat: false }, { dLin: 62, vel: { llega: 25 }, ignora: ['A'] }), B({ entra: OESTE }, { dLin: 34 })],
        textos: { inicio: 'Semáforo en rojo. Hay dos líneas de detención y, entre ellas, una moto pintada. A va a girar a la derecha.', 'A:para': 'A se detiene en la primera línea. La zona de delante es para las motos.', 'M:para': 'La moto pasa despacio y espera delante, donde todos la ven.', 'sem:verde3': 'Verde: sale primero la moto.', 'A:gira': 'Y A gira sin cruzarse con ella.', fin: 'En rojo, en esa zona solo pueden esperar los vehículos que lleva pintados.' } },
      { n: 'Mal: A ocupa la zona de las motos', ok: false,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 26, invadeZona: true, cedeBici: false, ignora: ['M'], atento: false }), otro('M', NEGRO, 'Moto', 'moto')({ entra: SUR, bEnt: 3.3 }, { dLin: 58, vel: { llega: 25 }, atento: false, ignora: ['A'], reac: 1.1 }), B({ entra: OESTE }, { dLin: 34 })],
        textos: { inicio: 'Semáforo en rojo. Hay dos líneas de detención y, entre ellas, una moto pintada. A va a girar a la derecha.', 'A:para': 'A avanza hasta la segunda línea y ocupa la zona de las motos.', 'M:para': 'La moto se queda a su lado, donde A no la ve.', choque: 'Verde. A gira a la derecha y corta a la moto.', fin: 'La zona sirve para que la moto se vea. Ocupada, tiene que esperar en el ángulo muerto.' } },
    ],
  },
  {
    id: 'MV-08', grupo: 'marcas', corto: 'Línea de detención', titulo: 'Línea de detención retrasada: deja sitio al que gira', yo: 'A', dur: 24,
    cruce: { forma: 'cruz', carriles: 1, rc: 6, retrasa: [0, 0, 0, 6], semaforo: { ciclo: [{ dur: 16, verde: [ESTE, OESTE] }, { dur: 24, verde: [NORTE, SUR] }] } },
    norma: 'RGC anexo I, marca vial M-4.1 (línea de detención)', fuente: NOR,
    variantes: [
      { n: 'Bien: para antes de la línea', ok: true,
        actores: [A({ entra: SUR }, { dLin: 27 }), otro('K', BLANCO, 'Camión', 'camion')({ entra: ESTE, gira: 'izq', cEnt: 0 }, { dLin: 50, vel: { giro: 14 }, ignora: ['A'] })],
        textos: { inicio: 'Semáforo en rojo. La línea de detención está más atrás de lo normal.', 'A:para': 'A se detiene antes de la línea, aunque quede hueco delante.', 'K:gira': 'Un camión entra girando en la calle de A y necesita ese sitio.', 'K:sale': 'Ha cabido sin tocar a nadie.', fin: 'La línea está donde hace falta. Ninguna parte del coche debe rebasarla.' } },
      { n: 'Mal: se adelanta hasta la esquina', ok: false,
        actores: [A({ entra: SUR }, { dLin: 32, saltaRojo: true, cede: false, atento: false, paraEn: [{ dLin: -4.2, hasta: 40 }], avisos: [{ t: 6.6, suceso: 'rebasa' }] }), otro('K', BLANCO, 'Camión', 'camion')({ entra: ESTE, gira: 'izq', cEnt: 0 }, { dLin: 58, vel: { giro: 14 }, atento: false, ignora: ['A'] })],
        textos: { inicio: 'Semáforo en rojo. La línea de detención está más atrás de lo normal.', 'A:rebasa': 'A pasa la línea y se para en la esquina: «así salgo antes».', 'K:gira': 'El camión empieza a girar y ya no le queda sitio.', choque: 'Golpe. El camión le da en la esquina.', fin: 'Esos seis metros eran para los que giran.' } },
    ],
  },
  {
    id: 'MV-09', grupo: 'marcas', corto: 'Plazas de colores', titulo: 'Plaza azul, carga y descarga o silla de ruedas: cuál puedes usar', yo: 'A',
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: CEDA_EO },
    norma: 'RGC arts. 94.1.j, 94.2.b y 94.2.c; anexo I, marcas viales M-6.8, M-7.3 y M-7.4', fuente: NOR, senales: [{ tipo: 'R-308', q: SUR, d: 50, texto: 'EXCEPTO|CARGA Y|DESCARGA' }],
    pintadas: [{ que: 'linea', pts: [[56, 5.2], [38, 5.2]], color: 'amarilla', ancho: 0.12 }, ...[56, 50, 44, 38].map(a => ({ que: 'linea', pts: [[a, 5.2], [a, 7.25]], color: 'amarilla', ancho: 0.12 })), { que: 'texto', en: [47.4, 6.2], t: 'C / D', ancho: 1.5, alto: 1, color: 'amarilla' },
      { que: 'linea', pts: [[37.6, 5.2], [31.6, 5.2]], ancho: 0.12 }, ...[37.6, 31.6].map(a => ({ que: 'linea', pts: [[a, 5.2], [a, 7.25]], ancho: 0.12 })), { que: 'dibujo', t: 'pmr', en: [35.4, 6.2], ancho: 1.3, alto: 1.6 },
      { que: 'linea', pts: [[31, 5.2], [13, 5.2]], color: 'azul', ancho: 0.12 }, ...[31, 25, 19, 13].map(a => ({ que: 'linea', pts: [[a, 5.2], [a, 7.25]], color: 'azul', ancho: 0.12 }))],
    variantes: [
      { n: 'Bien: usa la plaza azul y saca el tique', ok: true, cola: 4,
        actores: [A({ libre: { brazo: SUR, a: 82, carril: 0, sentido: 'llega', quedaParado: true, pasos: [{ m: 8, v: 28 }, { m: 13, v: 25, suceso: 'mira' }, { m: 19, v: 20, suceso: 'silla' }, { m: 16.5, ab: 6.35, v: 14, int: 'der', suceso: 'aparta' }, { m: 1, v: 5, suceso: 'quieto' }] } }, { v0: 30 }), { id: 'K', nombre: 'Reparto', tipo: 'furgo', color: BLANCO, ruta: { fijo: { brazo: SUR, a: 41, b: 6.25, sentido: 'llega' } } }, enLinea('K2', 16)],
        textos: { inicio: 'A busca sitio. Hay plazas amarillas, una con una silla de ruedas y otras azules.', 'A:mira': 'Las amarillas son para carga y descarga. Ahí hay una furgoneta de reparto.', 'A:silla': 'La de la silla de ruedas está libre, pero es solo para quien tiene la tarjeta.', 'A:aparta': 'Las azules sí puede usarlas: son de tiempo limitado.', fin: 'En la zona azul hay que poner el tique o el distintivo que diga la señal, y marcharse a la hora.' } },
      { n: 'Mal: «son cinco minutos»', ok: false, espera: 'B:busca',
        actores: [A({ fijo: { brazo: SUR, a: 34.6, b: 6.35, sentido: 'llega' } }), B({ libre: { brazo: SUR, a: 88, carril: 0, sentido: 'llega', pasos: [{ m: 24, v: 28 }, { m: 19, v: 9, suceso: 'busca' }, { m: 60, v: 24, suceso: 'sigue' }] } }, { v0: 28, nombre: 'B (con tarjeta)' }), { id: 'K', nombre: 'Reparto', tipo: 'furgo', color: BLANCO, ruta: { fijo: { brazo: SUR, a: 41, b: 6.25, sentido: 'llega' } } }, enLinea('K1', 28, VERDE), enLinea('K2', 22, NARANJA), enLinea('K3', 16, MORADO)],
        textos: { inicio: 'A ha dejado el coche en la plaza de la silla de ruedas y se ha ido «cinco minutos».', 'B:busca': 'Llega B, que lleva a una persona con movilidad reducida y tiene la tarjeta. Su plaza está ocupada.', 'B:sigue': 'Tiene que seguir y buscar sitio lejos.', fin: 'En esa plaza está prohibido parar y estacionar sin tarjeta, ni siquiera un momento.' } },
    ],
  },
  {
    id: 'MV-10', grupo: 'marcas', corto: 'Número en tu carril', titulo: 'Un 30 pintado en tu carril: vale para tu carril', yo: 'A', dur: 18,
    via: { clase: 'calle', carriles: 2, vmax: 50, vista: 90, encuadre: 42, aparca: 'der' },
    norma: 'RGC anexo I, marcas viales M-6.6 y M-6.7; art. 147.2.e', fuente: NOR,
    pintadas: [-40, 4].map(u => ({ que: 'limite', en: [u, 5.25], t: '30' })),
    variantes: [
      { n: 'Bien: baja a 30 en su carril', ok: true, cola: 3,
        actores: [Av({ u: -92, carril: 1, v: 45, vel: 45, plan: [{ cuando: { u: -76 }, haz: 'vel', v: 29, suceso: 'lee' }, marca({ u: -34 }, 'baja')] }), Bv({ u: -112, carril: 2, vel: 47, plan: [marca({ u: -4 }, 'pasa')] }), Cv({ u: -30, carril: 1, vel: 27 })],
        textos: { inicio: 'Calle de 50 con dos carriles. En el derecho hay un 30 pintado en el suelo.', 'A:lee': 'A va por ese carril: levanta el pie.', 'A:baja': 'Pasa por encima del número a 30.', 'B:pasa': 'B, por el otro carril, sigue a menos de 50. Para él no vale ese 30.', fin: 'El número pintado obliga como la señal redonda, pero solo a quien va por ese carril.' } },
      { n: 'Mal: sigue a 50', ok: false, espera: 'A:encima',
        actores: [Av({ u: -92, carril: 1, v: 49, vel: 49, atento: false, plan: [marca({ u: -62 }, 'nolee'), { cuando: { cerca: ['C', 14] }, haz: 'frena', dec: 6.5, hasta: 18, suceso: 'encima' }, { haz: 'vel', v: 20 }] }), Bv({ u: -98, carril: 2, vel: 47 }), Cv({ u: -30, carril: 1, vel: 22 })],
        textos: { inicio: 'Calle de 50 con dos carriles. En el derecho hay un 30 pintado en el suelo.', 'A:nolee': 'A mira las señales de los lados y no ve ninguna. No mira el suelo.', 'A:encima': 'C va a la velocidad de ese carril y A se lo encuentra encima.', fin: 'Las señales también pueden estar en el suelo. Hay que leerlo igual que el poste.' } },
    ],
  },
];
