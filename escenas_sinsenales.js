// escenas_sinsenales.js — «Sin señales»: diez sitios sin señales ni semáforos (SN-01 a SN-10). Artículos 57, 60, 62, 66 y 72 del Reglamento General de
// Circulación. La frase que sostiene cada escena, en normas.md (carpeta del ayudante). Sin repetir C-01 a C-10, E-01, E-05, E-06 ni AN-04.
// Lo que se pinta de más (camino, raíles, seto, cancela, surtidores), en piezas_marcas.js. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, BLANCO = 0xe9e9ee, LANA = 0xe6dfcf, PARDO = 0x6b5a45;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3, NOR = 'Norma';
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const otro = (id, color, nombre = id, tipo = 'turismo') => (ruta, x = {}) => ({ id, nombre, tipo, color, ruta, ...x });
const B = otro('B', ROJO), C = otro('C', VERDE), T = otro('T', VERDE, 'Tractor', 'tractor');
const v = (llega, x = {}) => ({ llega, cruza: llega, sale: llega, ...x }), CAMPO = { urbana: false, limite: 60 };
const arco = (cx, cy, r, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const h = (a0 + (a1 - a0) * i / n) * Math.PI / 180, s = a1 > a0 ? 1 : -1; return [+(cx + s * r * Math.sin(h)).toFixed(2), +(cy - s * r * Math.cos(h)).toFixed(2)]; });      // de rumbo a0 a rumbo a1
// salida de una propiedad por el sur: recta de abajo arriba por x = X0 y giro a la derecha hacia el este
const X0 = 1.75, SALE_DER = [[X0, -24], [X0, -7.25], ...arco(X0 + 5.5, -7.25, 5.5, 90, 0), [90, -1.75]];

const AVISA_DER = [[5, 17, 27, 'der']];

export const GRUPOS_SINSENALES = [{ id: 'sinsenales', nombre: 'Caminos, fincas y pueblos sin señales' }];
export const ESCENAS_SINSENALES = [
  {
    id: 'SN-01', grupo: 'sinsenales', corto: 'De tierra a la izquierda', titulo: 'Sales de un camino de tierra a la izquierda y por el asfalto viene un tractor', yo: 'A', ...CAMPO,
    cruce: { forma: 'T', falta: NORTE, carriles: 1, tierra: [SUR] }, norma: 'RGC arts. 57.1.a y 74.1', fuente: NOR,
    variantes: [
      { n: 'Bien: cede a los dos lados', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 34, vel: { llega: 25, linea: 10 } }), T({ entra: OESTE }, { dLin: 52, vel: v(28) }), B({ entra: ESTE }, { dLin: 138, vel: v(55) })],
        textos: { inicio: 'A sale de un camino de tierra y quiere ir a la izquierda. No hay señales. Por la carretera se acercan un tractor y un coche.', 'A:cede': 'A se detiene antes de la carretera.', 'T:sale': 'Pasa el tractor. Viene por la izquierda y despacio, pero va por el asfalto.', 'B:sale': 'Y pasa B, por la derecha.', 'A:gira': 'Libre a los dos lados: A sale.', fin: 'Desde un camino de tierra se cede a todos los que van por la vía asfaltada, vengan por donde vengan.' } },
      { n: 'Mal: «viene por mi izquierda»', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 30, vel: { llega: 25, linea: 14, giro: 14 }, cede: false, atento: false, avisos: [{ t: 3, suceso: 'piensa' }] }), T({ entra: OESTE }, { dLin: 41.5, vel: v(28), reac: 1.2 })],
        textos: { inicio: 'A sale de un camino de tierra y quiere ir a la izquierda. No hay señales. Por la carretera se acerca un tractor.', 'A:piensa': 'A piensa que tiene paso: el tractor viene por su izquierda.', choque: 'Golpe. El tractor tenía preferencia.', fin: 'La regla de la derecha no vale si una vía está asfaltada y la otra no.' } },
    ],
  },
  {
    id: 'SN-02', grupo: 'sinsenales', corto: 'Dos caminos de tierra', titulo: 'Se cruzan dos caminos de tierra: aquí sí manda la derecha', yo: 'A', ...CAMPO, limite: 40,
    cruce: { forma: 'cruz', carriles: 1, w: 3, tierra: [ESTE, NORTE, OESTE, SUR] }, pintadas: [{ que: 'caja' }], norma: 'RGC art. 57.1', fuente: NOR,
    variantes: [
      { n: 'Bien: cede al tractor de su derecha', ok: true,
        actores: [A({ entra: SUR }, { dLin: 38, vel: v(28) }), T({ entra: ESTE }, { dLin: 34, vel: v(20) })],
        textos: { inicio: 'Dos caminos de tierra iguales, sin señales. Un tractor llega por la derecha.', 'A:cede': 'Las dos vías son iguales: vale la regla general. A cede a su derecha.', 'A:entra': 'Pasa el tractor y después A.', fin: 'Asfalto contra tierra, gana el asfalto. Tierra contra tierra, pasa quien viene por la derecha.' } },
      { n: 'Mal: «yo voy más rápido»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 40, vel: v(35), cede: false, atento: false, modera: false }), T({ entra: ESTE }, { dLin: 20.5, vel: v(20), modera: false, reac: 1.5 })],
        textos: { inicio: 'Dos caminos de tierra iguales, sin señales. Un tractor llega por la derecha.', 'A:seCuela': 'A no afloja: cree que le da tiempo.', choque: 'Golpe. El tractor venía por la derecha.', fin: 'En tierra, además, se frena peor.' } },
    ],
  },
  {
    id: 'SN-03', grupo: 'sinsenales', corto: 'Tierra sin visibilidad', titulo: 'Sales de un camino de tierra y un seto te tapa la carretera', yo: 'A', ...CAMPO,
    cruce: { forma: 'T', falta: NORTE, carriles: 1, tierra: [SUR] }, norma: 'RGC arts. 57.1.a, 58.1 y 46.1.h', fuente: NOR,
    pintadas: [{ que: 'seto', pts: [[7.2, -4.9], [7.2, -34]], alto: 2.1 }, { que: 'seto', pts: [[7.2, 4.9], [7.2, 22]], alto: 2.1 }],
    variantes: [
      { n: 'Bien: para y se asoma', ok: true,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 34, asoma: 1.6, vel: { llega: 22, linea: 9 } }), B({ entra: OESTE }, { dLin: 126, vel: v(55) })],
        textos: { inicio: 'A sale de un camino de tierra a la carretera. Los setos no dejan ver si viene alguien.', 'A:cede': 'A llega muy despacio y se asoma poco a poco.', 'B:sale': 'Ya ve la carretera: viene B. Le deja pasar.', 'A:gira': 'Ahora sale.', fin: 'Si no ves, no supongas que no viene nadie. Asómate despacio y para antes de estorbar.' } },
      { n: 'Mal: sale sin ver', ok: false,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 34, cede: false, atento: false, modera: false, vel: { llega: 22, linea: 20, giro: 16 } }), B({ entra: OESTE }, { dLin: 93, vel: v(55), reac: 1.3 })],
        textos: { inicio: 'A sale de un camino de tierra a la carretera. Los setos no dejan ver si viene alguien.', 'A:seCuela': 'A no ve a nadie y sale sin parar.', choque: 'Golpe. B estaba detrás del seto.', fin: 'Que no lo veas no quiere decir que no esté.' } },
    ],
  },
  {
    id: 'SN-04', grupo: 'sinsenales', corto: 'Calle con raíles', titulo: 'Sin señales y un tranvía por la izquierda: pasa el tranvía', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1 }, norma: 'RGC art. 57.1.b', fuente: NOR,
    pintadas: [{ que: 'railes', brazo: ESTE, a0: -150, a1: 150, b: [-1.75, 1.75], catenaria: true, postes: [-120, -90, -60, -30, 30, 60, 90, 120], borde: 5.2 }],
    variantes: [
      { n: 'Bien: deja pasar al tranvía', ok: true,
        actores: [A({ entra: SUR }, { dLin: 36, deja: ['T'] }), { ...otro('T', ROJO, 'Tranvía', 'tranvia')({ entra: OESTE }, { dLin: 52, vel: v(28), cede: false, modera: false }) }, C({ entra: NORTE }, { dLin: 50, deja: ['T'] })],
        textos: { inicio: 'Cruce sin señales. Por la otra calle hay raíles y viene un tranvía por la izquierda de A.', 'A:cede': 'A se detiene. Con los raíles no vale mirar solo a la derecha.', 'T:sale': 'El tranvía necesita mucho espacio para frenar y no puede esquivar.', 'A:entra': 'Cuando ha pasado entero, cruza A.', fin: 'Los vehículos que van por raíles pasan antes que los demás usuarios.' } },
      { n: 'Mal: «viene por mi izquierda»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 38, cede: false, atento: false, modera: false }), { ...otro('T', ROJO, 'Tranvía', 'tranvia')({ entra: OESTE }, { dLin: 38, vel: v(28), cede: false, modera: false, reac: 0.8 }) }],
        textos: { inicio: 'Cruce sin señales. Por la otra calle hay raíles y viene un tranvía por la izquierda de A.', 'A:seCuela': 'A aplica la regla de la derecha y no afloja.', choque: 'Golpe. El tranvía ha frenado, pero no podía parar a tiempo.', fin: 'La regla de la derecha tiene esta excepción: los raíles.' } },
    ],
  },
  {
    id: 'SN-05', grupo: 'sinsenales', corto: 'Salir de una gasolinera', titulo: 'Sales de repostar: cedes a todos los que van por la carretera', yo: 'A', ...CAMPO, dur: 22,
    cruce: { forma: 'T', falta: SUR, carriles: 1, senal: ['', 'ceda', '', ''], flechas: false }, norma: 'RGC arts. 72.1 y 72.3', fuente: NOR,
    pintadas: [{ que: 'camino', brazo: 0, pts: [[X0, -16], [X0, -3.6]], ancho: 6 }, { que: 'camino', brazo: 0, pts: [[X0 - 11, -23.4], [X0 + 11, -23.4]], ancho: 15, liso: true }, { que: 'gasolinera', brazo: 0, en: [X0, -25] }],
    variantes: [
      { n: 'Bien: para en el borde y espera', ok: true,
        actores: [A({ traza: [SALE_DER], avisa: AVISA_DER }, { t0: 1.2, cede: false, atento: false, mira: false, paraEn: [{ s: 15.6, hasta: 11.6 }], vel: { sale: 55 }, avisos: [{ t: 2, suceso: 'avanza' }, { t: 6, suceso: 'espera' }, { t: 12, suceso: 'sale2' }] }), B({ entra: OESTE }, { dLin: 124, vel: v(58) }), C({ entra: ESTE }, { dLin: 90, vel: v(58) })],
        textos: { inicio: 'A ha repostado y vuelve a la carretera. En la salida no hay ninguna señal.', 'A:avanza': 'Avanza despacio hasta el borde.', 'A:espera': 'Se detiene sin asomar el morro. B viene por el carril en el que quiere entrar.', 'A:sale2': 'Ha pasado B: intermitente y se incorpora.', fin: 'Quien sale de una gasolinera, un aparcamiento o un garaje cede siempre a los que ya circulan.' } },
      { n: 'Mal: sale sin parar', ok: false,
        actores: [A({ traza: [SALE_DER], avisa: AVISA_DER }, { t0: 1.2, cede: false, atento: false, mira: false, vel: { sale: 55 }, avisos: [{ t: 2, suceso: 'avanza' }, { t: 4.4, suceso: 'sinParar' }] }), B({ entra: OESTE }, { dLin: 108, vel: v(58), reac: 1.2 })],
        textos: { inicio: 'A ha repostado y vuelve a la carretera. En la salida no hay ninguna señal.', 'A:avanza': 'Va hacia la carretera sin mirar a los lados.', 'A:sinParar': '«No hay ceda ni stop.» Sale sin parar.', choque: 'Golpe. B iba por la carretera.', fin: 'No hace falta una señal: al incorporarte desde fuera de la vía, cedes tú.' } },
    ],
  },
  {
    id: 'SN-06', grupo: 'sinsenales', corto: 'Salir de una finca', titulo: 'Un amigo te hace gestos para que salgas: el que cede sigues siendo tú', yo: 'A', ...CAMPO, dur: 22,
    cruce: { forma: 'T', falta: SUR, carriles: 1, senal: ['', 'ceda', '', ''], flechas: false }, norma: 'RGC arts. 72.1 y 72.2', fuente: NOR,
    pintadas: [{ que: 'camino', brazo: 0, pts: [[X0, -46], [X0, -4]], ancho: 4.4, tierra: true }, { que: 'cancela', brazo: SUR, en: [13, X0], ancho: 4.4 }, { que: 'seto', brazo: SUR, pts: [[13, -2.2], [13, -30]], alto: 1.7 }, { que: 'seto', brazo: SUR, pts: [[13, 5.6], [13, 30]], alto: 1.7 }, { que: 'persona', brazo: SUR, en: [5.6, -2.3], mira: -25, modelo: 'adulto2', color: PARDO, alto: 0.15 }],
    variantes: [
      { n: 'Bien: agradece el gesto, pero mira', ok: true,
        actores: [A({ traza: [SALE_DER], avisa: AVISA_DER }, { t0: 1.2, cede: false, atento: false, mira: false, paraEn: [{ s: 15.6, hasta: 11.6 }], vel: { sale: 55 }, avisos: [{ t: 2.4, suceso: 'gesto' }, { t: 6, suceso: 'espera' }, { t: 12, suceso: 'sale2' }] }), B({ entra: OESTE }, { dLin: 124, vel: v(58) })],
        textos: { inicio: 'A sale de una finca. Un amigo le espera junto a la carretera.', 'A:gesto': '«Venga, sal, que no viene nadie.»', 'A:espera': 'A se detiene en el borde y mira él mismo: viene B.', 'A:sale2': 'Ha pasado B. Ahora sale.', fin: 'Pueden ayudarte a mirar, pero la obligación de ceder sigue siendo del conductor.' } },
      { n: 'Mal: se fía y sale', ok: false,
        actores: [A({ traza: [SALE_DER], avisa: AVISA_DER }, { t0: 1.2, cede: false, atento: false, mira: false, vel: { sale: 55 }, avisos: [{ t: 2.4, suceso: 'gesto' }, { t: 4.4, suceso: 'sinParar' }] }), B({ entra: OESTE }, { dLin: 108, vel: v(58), reac: 1.2 })],
        textos: { inicio: 'A sale de una finca. Un amigo mira la carretera desde fuera.', 'A:gesto': '«Venga, sal, que no viene nadie.»', 'A:sinParar': 'A se fía y sale sin pararse a mirar.', choque: 'Golpe. El amigo no había visto a B.', fin: 'El gesto de otra persona no da preferencia. Responde quien conduce.' } },
    ],
  },
  {
    id: 'SN-07', grupo: 'sinsenales', corto: 'Pueblo sin marcas', titulo: 'Pueblo sin señales ni pintura: la calle ancha no manda', yo: 'A',
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, w: 3, marcas: false, flechas: false }, norma: 'RGC art. 57.1', fuente: NOR,
    variantes: [
      { n: 'Bien: cede al de la calle estrecha', ok: true,
        actores: [A({ entra: SUR, cEnt: 0, cSal: 0 }, { dLin: 38, vel: v(28) }), B({ entra: ESTE }, { dLin: 36, vel: v(24) }), C({ entra: OESTE }, { dLin: 46, vel: v(24) })],
        textos: { inicio: 'Un pueblo sin señales ni marcas. A va por la calle ancha. Por la derecha, de una calle estrecha, llega B.', 'A:cede': 'A reduce y cede: B viene por su derecha.', 'C:cede': 'C llega por la izquierda de A: le toca esperar a los dos.', 'A:entra': 'Pasa B y luego A. El ancho de la calle no da preferencia.', fin: 'Sin señales, las calles asfaltadas son todas iguales. Pasa quien viene por la derecha.' } },
      { n: 'Mal: «la mía es la principal»', ok: false,
        actores: [A({ entra: SUR, cEnt: 0, cSal: 0 }, { dLin: 44, vel: v(30), cede: false, atento: false, modera: false }), B({ entra: ESTE }, { dLin: 33.5, vel: v(24), modera: false, reac: 1 })],
        textos: { inicio: 'Un pueblo sin señales ni marcas. A va por la calle ancha. Por la derecha, de una calle estrecha, llega B.', 'A:seCuela': 'A no afloja: cree que la calle ancha es la que manda.', choque: 'Golpe. B tenía preferencia.', fin: 'La calle principal solo lo es si lo dice una señal.' } },
    ],
  },
  {
    id: 'SN-08', grupo: 'sinsenales', corto: 'Apartadero', titulo: 'Carretera de un carril con apartadero: el otro ya ha entrado', yo: 'A', dur: 28,
    via: { clase: 'convencional', vmax: 50, vista: 100, w: 3.2, arcen: 1, encuadre: 52, linea: [[9999, 'ninguna']], estrecho: { u0: -70, u1: 75, ancho: 3.5, trans: 16 }, apartadero: { u0: -28, u1: -4, w: 3, cuna: 10 } }, norma: 'RGC arts. 60.1 y 62.1', fuente: NOR,
    variantes: [
      { n: 'Bien: se mete en el apartadero', ok: true,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, u: -84, v: 35, vel: 35, tFrente: 0, tPeligro: 0, cede: false, plan: [{ cuando: { t: 1.6 }, haz: 'vel', v: 20, suceso: 've' }, { cuando: { u: -39 }, haz: 'carril', a: 'apartadero', cede: false, avisa: 0, dur: 2.5, suceso: 'seAparta' }, { haz: 'para', u: -6, hasta: { pasa: 'T' } }, { haz: 'carril', a: 1, avisa: 1.2, suceso: 'vuelve' }] },
          { id: 'T', nombre: 'Tractor', tipo: 'tractor', color: VERDE, sentido: -1, u: 58, v: 22, vel: 22, tFrente: 0, tPeligro: 0, cede: false }],
        textos: { inicio: 'Carretera llana en la que solo cabe uno. No hay señales. Un tractor ya viene por el tramo estrecho.', 'A:ve': 'El tractor ha entrado antes: pasa él.', 'A:seAparta': 'A tiene delante un apartadero y se mete.', 'A:para': 'Espera ahí, sin estorbar.', 'A:vuelve': 'Ha pasado. Intermitente y sigue.', fin: 'En llano y sin señales pasa quien ha entrado primero. El apartadero está para esperar al otro.' } },
      { n: 'Mal: pasa de largo', ok: false, espera: 'A:atras', dur: 28,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, u: -84, v: 35, vel: 35, tFrente: 1.2, tPeligro: 1.2, cede: false, plan: [{ cuando: { t: 4 }, haz: 'luces', que: null, suceso: 'sigue' }, { cuando: { parado: 'A', t: 7 }, haz: 'atras', m: 20, v: 8 }, { haz: 'para', ya: true }] },
          { id: 'T', nombre: 'Tractor', tipo: 'tractor', color: VERDE, sentido: -1, u: 58, v: 22, vel: 22, tFrente: 0.6, tPeligro: 0.6, cede: false, plan: [{ cuando: { t: 9 }, haz: 'para', ya: true }] }],
        textos: { inicio: 'Carretera llana en la que solo cabe uno. No hay señales. Un tractor ya viene por el tramo estrecho.', 'A:sigue': 'A ve el tractor y el apartadero, y sigue recto.', 'A:deFrente': 'Frente a frente. No caben.', 'A:atras': 'A tiene que volver marcha atrás hasta el apartadero que había dejado pasar.', fin: 'Con esperar unos segundos en el apartadero habría bastado.' } },
    ],
  },
  {
    id: 'SN-09', grupo: 'sinsenales', corto: 'Glorieta sin señales', titulo: 'Glorieta sin ninguna señal: pasa el que está dentro', yo: 'A', glorieta: { carriles: 1, sinSenales: true },
    norma: 'RGC art. 57.1.c', fuente: NOR,
    variantes: [
      { n: 'Bien: cede al que está dentro', ok: true,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 17.5, t0: 0.6 }), B({ entra: OESTE, salidas: 2 }, { s0: 40 })],
        textos: { inicio: 'Una glorieta sin señales ni ceda pintado. B está entrando antes, por la izquierda de A.', 'A:cede': 'A cede: B ya está dentro.', 'A:entra': 'Pasa B y entra A.', fin: 'En una glorieta sin señales, quien está dentro pasa antes que quien quiere entrar.' } },
      { n: 'Mal: «vengo por su derecha»', ok: false,
        actores: [A({ entra: SUR, salidas: 2 }, { s0: 17.5, t0: 0.6, cede: false, atento: false }), B({ entra: OESTE, salidas: 2 }, { s0: 40 })],
        textos: { inicio: 'Una glorieta sin señales ni ceda pintado. B está entrando antes, por la izquierda de A.', 'B:entra': 'A no ve ningún ceda y aplica la regla de la derecha.', choque: 'Golpe. En la glorieta no vale esa regla.', fin: 'Las glorietas son una excepción a la regla de la derecha, también cuando no tienen señales.' } },
    ],
  },
  {
    id: 'SN-10', grupo: 'sinsenales', corto: 'Giras y hay ganado', titulo: 'Giras y unas vacas cruzan la carretera en la que entras', yo: 'A', ...CAMPO, dur: 26,
    cruce: { forma: 'T', falta: NORTE, carriles: 1, senal: ['', '', '', 'ceda'] }, norma: 'RGC art. 66.1.b', fuente: NOR,
    variantes: [
      { n: 'Bien: espera a que pasen', ok: true,
        actores: [A({ entra: OESTE, gira: 'der' }, { dLin: 62, vel: v(45, { giro: 14 }) }), ...[0, 1, 2, 3].map(i => otro('V' + (i + 1), i % 2 ? PARDO : LANA, 'Vaca', 'vaca')({ cruza: SUR, lado: 'der', a: 23 - i * 1.7, llega: 'frente', sigue: 'frente', despues: 9 }, { dLin: -0.5 + i * 2.7, vel: { anda: 4 }, mira: false }))],
        textos: { inicio: 'A va a girar a la derecha. En la otra carretera, unas vacas empiezan a cruzar. No hay ninguna señal.', 'A:cedePeaton': 'A se detiene antes de llegar a ellas y no toca el claxon.', 'V4:sale': 'Sale la última vaca. Ahora sí sigue A, despacio.', fin: 'Al girar para entrar en otra vía, los animales que la cruzan pasan primero, aunque no haya paso para ellos.' } },
      { n: 'Mal: intenta pasar entre ellas', ok: false,
        actores: [A({ entra: OESTE, gira: 'der' }, { dLin: 50, vel: v(45, { giro: 18 }), atento: false, cedePie: 'nunca' }), ...[0, 1, 2, 3].map(i => otro('V' + (i + 1), i % 2 ? PARDO : LANA, 'Vaca', 'vaca')({ cruza: SUR, lado: 'der', a: 23 - i * 1.7, llega: 'frente', sigue: 'frente', despues: 9 }, { dLin: -0.5 + i * 2.7, vel: { anda: 4 }, mira: false, atento: false }))],
        textos: { inicio: 'A va a girar a la derecha. En la otra carretera, unas vacas empiezan a cruzar. No hay ninguna señal.', 'A:gira': 'A gira sin mirar qué hay en la otra carretera.', choque: 'Golpe con una vaca.', fin: 'Quien gira tiene que mirar antes la vía en la que va a entrar.' } },
    ],
  },
];
