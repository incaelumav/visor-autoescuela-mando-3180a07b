// escenas_n_curvas.js — «Curvas y caminos» (CV-01…). Casos nuevos del 28/12/2026: curvas, vaguadas, tractores, obras y adelantamientos que se tuercen.
// Todo va con tramos.js; la hondonada es via.vaguada (tapa de verdad: se calcula con el perfil). El dibujo de perfil y lo que no se ve, en piezas_n_curvas.js.
// Entre «Bien» y «Mal» cambian solo las decisiones. «mirada» es para el modo «primera mirada». PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, GRIS = 0x8a8f98;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: NARANJA, ...x });
const K = x => ({ id: 'K', nombre: 'Camión', tipo: 'camion', color: BLANCO, ...x });
const T = x => ({ id: 'T', nombre: 'Tractor', tipo: 'tractor_remolque', modelo: 'tapado', color: 0x2f7a3a, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const luces = (cuando, que, suceso) => ({ cuando, haz: 'luces', que, suceso });
const g = { grupo: 'n_curvas', yo: 'A' };
const CONV = { clase: 'convencional', vmax: 90, vista: 180, encuadre: 50 };
const naranjos = (u0, u1, l0, l1) => { const L = []; for (let u = u0; u <= u1; u += 6) for (let l = l0; l <= l1; l += 6) L.push({ tipo: 'arbol', especie: 'redondo', talla: 0.5, u, lat: l }); return L; };
// CV-10: dos filas de árboles que siguen rectas donde la carretera gira a la izquierda (radio R desde u = 7): cada punto de la recta, en metros de carretera y distancia al eje
const RECTO = (s, dy, R = 85, u0 = 7) => s < 0 ? [u0 + s, dy] : [u0 + R * Math.atan2(s, R + dy), Math.hypot(s, R + dy) - R];
const ARBOLES_RECTOS = [-6.6, 9].flatMap(dy => Array.from({ length: 24 }, (_, i) => RECTO(-105 + i * 9, dy)).filter(([u, d]) => Math.abs(d) > (dy < 0 && u > 7 ? 19 : 6.3)).map(([u, d]) => ({ tipo: 'arbol', talla: 0.8, u, lat: -d })));
const TA = x => ({ id: 'T', nombre: 'Tractor', tipo: 'tractor_apero', color: 0x2f7a3a, ...x });
// CV-13: quien va andando por el arcén, de cara al tráfico (art. 122.1), y el coche de detrás
const PF = ({ para } = {}) => ({ id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto5', color: 0x8a4fa0, sentido: -1, camino: [[47.5, 4.5], [para ? 33.6 : 6, 4.5]], v: 0, vel: 5.2, cuando: { t: 1 } });
const D13 = x => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: GRIS, u: -160, v: 62, vel: 62, distancia: 2, ...x });
// CV-14
const FU = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'furgo', color: BLANCO, ...x });
const B14 = plan => B({ sentido: -1, u: 175, v: 28, vel: 28, plan });
const NINO = () => ({ id: 'N', nombre: 'Niño', tipo: 'peaton', modelo: 'nino', color: ROJO, camino: [[22, 7.4], [22, 4.9]], v: 0, vel: 6, cuando: { tras: 'A:sale2', mas: 7.6 }, atento: false });

export const GRUPOS_N_CURVAS = [{ id: 'n_curvas', nombre: 'Curvas y caminos' }];
export const ESCENAS_N_CURVAS = [
  { id: 'CV-01', doc: 'CV-04', ...g, corto: 'Se abre hacia ti', titulo: 'En una curva, el que viene de frente pisa la línea central', dur: 18,
    via: { clase: 'convencional', vmax: 60, w: 3.3, arcen: 0.6, vista: 130, encuadre: 40, linea: [[Infinity, 'continua']], curva: { u0: -70, u1: 70, radio: 85, lado: 'izq', vision: 78, cuneta: true } }, real: [{ que: 'talud', u0: -75, u1: 75, lado: -1, alto: 6, fuera: 1.6 }],
    norma: 'RGC arts. 17.1, 29.1, 45 y 46.1.i', fuente: 'Norma; consejo habitual de conducción',
    mirada: { t: 4.2, pista: 'las ruedas de B sobre la línea', donde: 'B', conflicto: 'Si sigues igual, os rozáis en mitad de la curva.', falsas: ['la pared de roca', 'la cuneta'] },
    variantes: [
      { n: 'Bien: afloja y se pega a su derecha', ok: true, cola: 4, admite: ['deFrente', 'pisaContinua'],
        actores: [A({ u: -95, v: 54, vel: 54, plan: [{ cuando: { cerca: ['B', 74] }, haz: 'vel', v: 30, suceso: 've' }, { cuando: { cerca: ['B', 50] }, haz: 'carril', orilla: 0.5, dur: 1.6, int: false, cede: false, suceso: 'pega' }, { cuando: { pasa: 'B' }, haz: 'carril', orilla: 0, int: false, cede: false, suceso: 'cruzado' }, { haz: 'vel', v: 50 }] }), B({ sentido: -1, u: 102, v: 60, vel: 60, orilla: 0, atento: false, plan: [{ cuando: { t: 1 }, haz: 'carril', orilla: -1.05, dur: 2, int: false, cede: false, suceso: 'abre' }, { cuando: { pasa: 'A' }, haz: 'carril', orilla: 0, int: false, cede: false }] })],
        textos: { inicio: 'Carretera de montaña. A tu derecha hay una cuneta y a la izquierda, una pared que tapa la curva.', 'A:ve': 'B viene abierto, con las ruedas en la línea. Aflojas.', 'A:pega': 'Miras al hueco que te queda, no a B, y te acercas a tu borde sin pisar la cuneta.', 'A:cruzado': 'Ha pasado.', fin: 'El coche va adonde miras. Busca con los ojos el trozo libre, afloja y no sueltes tu derecha.' } },
      { n: 'Mal: se queda mirando sus faros', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -95, v: 54, vel: 54, atento: false, plan: [{ cuando: { cerca: ['B', 74] }, haz: 'carril', orilla: -0.45, dur: 2, int: false, cede: false, suceso: 'mira2' }] }), B({ sentido: -1, u: 102, v: 60, vel: 60, orilla: 0, atento: false, plan: [{ cuando: { t: 1 }, haz: 'carril', orilla: -1.05, dur: 2, int: false, cede: false, suceso: 'abre' }, { cuando: { pasa: 'A' }, haz: 'carril', orilla: 0, int: false, cede: false }] })],
        textos: { inicio: 'Carretera de montaña. A tu derecha hay una cuneta y a la izquierda, una pared que tapa la curva.', 'A:mira2': 'B viene abierto. Le miras los faros y, sin darte cuenta, llevas el coche hacia él.', choque: 'Os dais de lado, justo en la línea.', fin: 'B iba mal, pero tenías sitio a tu derecha. Si le miras a él, vas hacia él.' } },
      { n: 'Mal: volantazo a la cuneta', ok: false, espera: 'A:saleVia', cola: 5,
        actores: [A({ u: -95, v: 54, vel: 54, atento: false, saleVia: { u: -20, lado: 'der' }, plan: [marca({ cerca: ['B', 74] }, 'asusta')] }), B({ sentido: -1, u: 102, v: 60, vel: 60, orilla: 0, atento: false, plan: [{ cuando: { t: 1 }, haz: 'carril', orilla: -1.05, dur: 2, int: false, cede: false, suceso: 'abre' }, { cuando: { pasa: 'A' }, haz: 'carril', orilla: 0, int: false, cede: false }] })],
        textos: { inicio: 'Carretera de montaña. A tu derecha hay una cuneta y a la izquierda, una pared que tapa la curva.', 'A:asusta': 'B viene abierto y te asustas.', 'A:saleVia': 'Volantazo a la derecha, sin aflojar.', fin: 'Has esquivado a B, que cabía, y te has metido tú en la cuneta. Medio metro a la derecha y menos velocidad bastaban.' } } ] },

  { id: 'CV-02', doc: 'CV-05', ...g, corto: 'Recta con vaguada', titulo: 'La recta parece vacía, pero hay una vaguada en medio', dur: 37,
    via: { ...CONV, vista: 240, vaguada: { u: 75, hondo: 6, ancho: 65 }, linea: [[-140, 'discontinua'], [-85, 'preaviso'], [112, 'continua'], [1e9, 'discontinua']] }, perfil: { de: 'A', a: 'C', u0: -240, u1: 260, desde: 3 }, sinRotulo: { C: [2.4, 'C:asoma'] },
    norma: 'RGC arts. 84.1, 85.2 y 87.1.a', fuente: 'Norma',
    mirada: { t: 2.2, pista: 'un coche lejano que se hunde en la carretera', donde: 'C', conflicto: 'Entre tú y el horizonte hay una hondonada, y dentro viene un coche.', falsas: ['la furgoneta de delante', 'los árboles del fondo'] },
    variantes: [
      { n: 'Bien: espera a ver todo el tramo', ok: true, cola: 3,
        actores: [A({ u: -232, orilla: -0.45, v: 62, vel: 90, plan: [{ cuando: { t: 4.4 }, haz: 'adelanta', a: 'F', vel: 90, suceso: 'sale2' }], hueco0: 4 }), { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, u: -196, orilla: 0.3, v: 62, vel: 62, plan: [marca({ t: 2 }, 'hunde')] }, C({ sentido: -1, u: 176, v: 84, vel: 84, plan: [marca({ u: 21 }, 'asoma')] })],
        textos: { inicio: 'Una recta larga y una furgoneta lenta. A lo lejos se ve un coche.', 'F:hunde': 'El coche desaparece. No se ha desviado: ha bajado a una vaguada.', 'A:esperaVision': 'Ves el horizonte, pero no el trozo de en medio. Esperas.', 'C:asoma': 'Ahí estaba.', 'A:sale2': 'Pasada la vaguada se ve toda la carretera, y la línea ya deja. Ahora sí.', fin: 'No basta con ver el final de la recta. Tienes que ver todos los metros que vas a ocupar.' } },
      { n: 'Mal: «no viene nadie»', ok: false, espera: 'C:esquiva', cola: 5,
        actores: [A({ u: -232, orilla: -0.45, v: 62, vel: 90, plan: [{ cuando: { t: 2.8 }, haz: 'adelanta', a: 'F', mira: false, desiste: false, vel: 90, avisa: 1, suceso: 'sale2' }], hueco0: 4, tFrente: 0.4, tPeligro: 0.3 }), { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, u: -196, orilla: 0.3, v: 62, vel: 62, plan: [marca({ t: 2 }, 'hunde')] }, C({ sentido: -1, u: 176, v: 84, vel: 84, atento: false, plan: [marca({ u: 21 }, 'asoma'), { cuando: { cerca: ['A', 74] }, haz: 'carril', a: 'arcen', orilla: 0.5, dur: 1.3, int: false, cede: false, sigue: true, suceso: 'esquiva' }, { haz: 'vel', v: 40 }] })],
        textos: { inicio: 'Una recta larga y una furgoneta lenta. A lo lejos se ve un coche.', 'F:hunde': 'El coche desaparece.', 'A:sale2': '«Recta y vacía.» Sales a adelantar.', 'C:asoma': 'No estaba vacía: sale de la vaguada, de frente.', 'C:esquiva': 'Se tira al arcén para que quepáis los tres.', fin: 'Te ha salvado el arcén, y que C estuviera atento. Si un coche desaparece en una recta, la recta no es plana.' } } ] },

  { id: 'CV-03', doc: 'RA-01', ...g, corto: 'El que adelanta desiste', titulo: 'Te adelantan y se arrepiente: déjale volver detrás de ti', via: { ...CONV, vista: 230 }, dur: 24,
    norma: 'RGC arts. 85.2, 86.1 y 86.2', fuente: 'Norma',
    mirada: { t: 6.6, pista: 'un coche de frente, a lo lejos', donde: 'C', conflicto: 'B va por el carril contrario y va a necesitar un hueco, detrás o delante de ti.', falsas: ['el arcén de la derecha', 'la señal de velocidad'] },
    variantes: [
      { n: 'Bien: mantiene la marcha y B vuelve', ok: true, cola: 4, admite: ['desiste'],
        actores: [A({ u: -170, v: 72, vel: 72 }), B({ u: -200, v: 74, vel: 90, plan: [{ cuando: { t: 0.6 }, haz: 'adelanta', a: 'A', mira: false, reintenta: false, vel: 88 }] }), C({ sentido: -1, u: 545, v: 84, vel: 84, atento: false })],
        textos: { inicio: 'Vas a 72. B, detrás, quiere adelantarte.', 'B:saleAdelantar': 'B sale. Te acercas a tu derecha y no aceleras.', 'B:desiste': 'Viene C de frente y B frena: se vuelve atrás. Tú no frenas.', 'B:detras': 'Al seguir a tu ritmo, detrás de ti queda sitio y B vuelve.', fin: 'Si el que te adelanta frena, quiere volver detrás. Si frenas tú también, le quitas el sitio.' } },
      { n: 'Mal: frena a la vez que él', ok: false, espera: 'C:frenazo', cola: 5,
        actores: [A({ u: -170, v: 72, vel: 72, facilita: false, plan: [{ cuando: { tras: 'B:desiste', mas: 0.8 }, haz: 'para', ya: true, dec: 5, suceso: 'frena2' }] }), B({ u: -200, v: 74, vel: 90, plan: [{ cuando: { t: 0.6 }, haz: 'adelanta', a: 'A', mira: false, reintenta: false, vel: 88 }] }), C({ sentido: -1, u: 545, v: 84, vel: 84, tFrente: 3.4, tPeligro: 2.6 })],
        textos: { inicio: 'Vas a 72. B, detrás, quiere adelantarte.', 'B:saleAdelantar': 'B sale a adelantar.', 'B:desiste': 'Viene C de frente y B frena para volver detrás de ti.', 'A:frena2': 'Te asustas y frenas a su lado. Su hueco va con vosotros.', 'C:frenazo': 'B sigue en el carril contrario y C tiene que clavarse.', fin: 'Frenar parece lo prudente, pero aquí le cierra la vuelta. Mira qué hace él: si frena, tú sigues.' } },
      { n: 'Otra ocasión: quiere acabar por delante', ok: true, cola: 4, admite: ['apura', 'deFrente'],
        actores: [A({ u: -170, v: 72, vel: 72 }), B({ u: -190, v: 80, vel: 90, plan: [{ cuando: { t: 0.2 }, haz: 'adelanta', a: 'A', mira: false, desiste: false, vel: 90, vuelve: 14, durVuelta: 2.4 }] }), C({ sentido: -1, u: 480, v: 84, vel: 84, atento: false })],
        textos: { inicio: 'La misma recta. B sale antes y va más rápido.', 'B:saleAdelantar': 'B te está pasando.', 'A:afloja': 'Viene C, pero B ya va por delante de ti y sigue acelerando. Ahora sí aflojas.', 'B:vuelve': 'Tiene hueco delante y vuelve.', fin: 'Si frena, tú sigues. Si acelera y ya te pasa, aflojas. En los dos casos le dejas el sitio que necesita.' } } ] },

  { id: 'CV-04', doc: 'RA-03', ...g, corto: 'El tractor se abre', titulo: 'Un tractor se arrima a la derecha: va a girar a la izquierda', dur: 28,
    via: { ...CONV, vmax: 70, linea: [[8, 'continua'], [34, 'discontinua'], [1e9, 'continua']], obstaculos: [...naranjos(-60, 6, 11, 29), ...naranjos(36, 96, 11, 29)], sinPlantas: [[-70, 105, 5, 60]] }, real: [{ que: 'camino', u: 21, lado: -1, ancho: 6, largo: 60, radio: 7 }],
    norma: 'RGC arts. 84.1, 86.1 y 88.2', fuente: 'Norma; consejo de seguridad',
    mirada: { t: 4.5, pista: 'un camino a la izquierda, entre los naranjos', donde: { u: 21, der: -6 }, conflicto: 'El tractor se abre para girar a la izquierda, justo por donde ibas a pasar.', falsas: ['el hueco que deja a su izquierda', 'la línea continua'] },
    variantes: [
      { n: 'Bien: espera a saber qué hace', ok: true, cola: 3,
        actores: [A({ u: -130, v: 62, vel: 62, distancia: 2, plan: [marca({ tras: 'T:arrima', mas: 1.4 }, 'duda'), { haz: 'para', u: -8, b: 1.6, hasta: { tras: 'T:gira', mas: 7.5 } }, { haz: 'vel', v: 60, suceso: 'sigue2' }] }), T({ u: -50, v: 24, vel: 24, plan: [{ cuando: { t: 2.2 }, haz: 'carril', orilla: 0.75, dur: 2.6, int: false, cede: false, sigue: true, suceso: 'arrima' }, { haz: 'vel', v: 13 }, luces({ u: 0.5 }, 'izq', 'avisa2'), { cuando: { u: 13.2 }, haz: 'gira', lado: 'izq', radio: 9, largo: 46, suceso: 'gira' }] })],
        textos: { inicio: 'Un tractor con remolque, campos de naranjos y línea continua. La paja le tapa las luces.', 'T:arrima': 'Frena y se arrima a la derecha.', 'A:duda': 'Parece que te deja pasar. Pero hay un camino a la izquierda: puede que se esté abriendo para girar.', 'T:avisa2': 'Pone el intermitente izquierdo, pero la paja no te deja verlo.', 'T:gira': 'Giraba. Necesita toda la carretera para meter el remolque.', 'A:sigue2': 'El remolque ya está dentro. Sigues.', fin: 'A un tractor se le puede adelantar con línea continua, pero solo si no hay riesgo. Y con una entrada al lado, lo hay.' } },
      { n: 'Mal: «me está dejando pasar»', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -130, v: 62, vel: 62, distancia: 1.6, plan: [marca({ tras: 'T:arrima', mas: 1.4 }, 'duda'), { cuando: { t: 9.3 }, haz: 'adelanta', a: 'T', mira: false, desiste: false, vel: 48, avisa: 1, suceso: 'sale2' }] }), T({ u: -50, v: 24, vel: 24, facilita: false, atento: false, plan: [{ cuando: { t: 2.2 }, haz: 'carril', orilla: 0.75, dur: 2.6, int: false, cede: false, sigue: true, suceso: 'arrima' }, { haz: 'vel', v: 13 }, luces({ u: 0.5 }, 'izq', 'avisa2'), { cuando: { u: 13.2 }, haz: 'gira', lado: 'izq', radio: 9, largo: 46, suceso: 'gira' }] })],
        textos: { inicio: 'Un tractor con remolque, campos de naranjos y línea continua. La paja le tapa las luces.', 'T:arrima': 'Frena y se arrima a la derecha.', 'A:duda': '«Me deja pasar. Y a un tractor se le puede adelantar con continua.»', 'A:sale2': 'Sales por la izquierda.', 'T:gira': 'El tractor gira hacia el camino.', choque: 'Os encontráis en la entrada.', fin: 'Se apartaba para coger la curva, no para ti. Un vehículo largo se abre hacia el lado contrario antes de girar.' } } ] },

  { id: 'CV-05', doc: 'RA-08', ...g, corto: 'Señas del camión', titulo: 'Un camión te hace señas para que pases, y hay una curva', dur: 32,
    via: { ...CONV, vista: 240, curva: { u0: -130, u1: 0, radio: 220, lado: 'izq', vision: 135 }, linea: [[-190, 'discontinua'], [-150, 'preaviso'], [2, 'continua'], [1e9, 'discontinua']] }, real: [{ que: 'talud', u0: -115, u1: 5, lado: -1, alto: 5, fuera: 2.4 }],
    norma: 'RGC arts. 84.1, 86.1, 86.3 y 87.1.a', fuente: 'Norma',
    mirada: { t: 4, pista: 'la curva detrás del camión', donde: { u: -60, der: 0 }, conflicto: 'El camionero no te garantiza que no venga nadie: la curva lo tapa.', falsas: ['el intermitente derecho del camión', 'el arcén'] },
    variantes: [
      { n: 'Bien: da las gracias y mira él', ok: true, cola: 3,
        actores: [A({ u: -232, v: 58, vel: 88, distancia: 1.8, plan: [marca({ tras: 'K:cede2', mas: 2 }, 'gracias'), { cuando: { u: -8 }, haz: 'adelanta', a: 'K', vel: 88, suceso: 'sale2' }] }), K({ u: -196, v: 58, vel: 58, plan: [{ cuando: { t: 1.6 }, haz: 'vel', v: 42 }, luces({ t: 1.8 }, 'der', 'cede2'), marca({ t: 7 }, 'quita')] }), C({ sentido: -1, u: 150, v: 70, vel: 70, plan: [marca({ pasa: 'K' }, 'pasa2')] })],
        textos: { inicio: 'Llevas un camión delante. Hay una curva y la pared tapa lo que viene.', 'K:cede2': 'El camión afloja y pone el intermitente derecho: te está diciendo que pases.', 'A:gracias': 'Se agradece, pero desde tu sitio no ves la vuelta. Te quedas detrás.', 'C:pasa2': 'Venía C.', 'A:sale2': 'Acaba la curva, la línea deja y se ve toda la recta. Ahora adelantas.', fin: 'La seña del camionero ayuda, pero quien decide eres tú. Sales cuando lo ves, no cuando te lo dicen.' } },
      { n: 'Mal: «si él lo dice…»', ok: false, espera: 'A:desiste', cola: 5,
        actores: [A({ u: -232, v: 58, vel: 88, distancia: 1.8, plan: [{ cuando: { tras: 'K:cede2', mas: 1 }, haz: 'adelanta', a: 'K', mira: false, reintenta: false, vel: 80, avisa: 1, suceso: 'sale2' }], tFrente: 0.8, tPeligro: 0.5 }), K({ u: -196, v: 58, vel: 58, plan: [{ cuando: { t: 1.6 }, haz: 'vel', v: 42 }, luces({ t: 1.8 }, 'der', 'cede2'), marca({ t: 7 }, 'quita')] }), C({ sentido: -1, u: 150, v: 70, vel: 70, tFrente: 4, tPeligro: 2.2, plan: [marca({ pasa: 'K' }, 'pasa2')] })],
        textos: { inicio: 'Llevas un camión delante. Hay una curva y la pared tapa lo que viene.', 'K:cede2': 'El camión afloja y pone el intermitente derecho: te está diciendo que pases.', 'A:sale2': '«Si él lo dice, es que no viene nadie.» Sales en plena curva.', 'A:desiste': 'Aparece C. Frenas para volver detrás del camión.', 'A:detras': 'Por poco.', fin: 'El camionero ve algo más que tú, pero no responde por ti. Ni la seña ni la prisa cambian la línea continua.' } } ] },

  { id: 'CV-06', doc: 'OB-01', ...g, corto: 'Verde y aún sale', titulo: 'Semáforo de obra en verde, pero el último camión sigue dentro', dur: 34,
    via: { ...CONV, vmax: 60, vista: 170, linea: [[Infinity, 'continua']], obra: { u0: -20, u1: 62, lado: 1, trans: 14, semaforo: { fases: [[6, '-'], [3, '0'], [40, '+'], [5, '0']] } }, curva: { u0: 45, u1: 150, radio: 90, lado: 'izq', vision: 62 } }, real: [{ que: 'talud', u0: 42, u1: 150, lado: -1, alto: 5, fuera: 2.6 }],
    norma: 'RGC arts. 45, 46.1.h y 60.1', fuente: 'Norma',
    mirada: { t: 9.4, pista: 'la caja del camión, aún entre los conos', donde: 'K', conflicto: 'El semáforo ya está verde, pero el paso no está libre.', falsas: ['la luz verde', 'el montón de tierra'] },
    variantes: [
      { n: 'Bien: espera a que salga entero', ok: true, cola: 3.5,
        actores: [A({ u: -120, v: 50, vel: 50, plan: [marca({ t: 9.2 }, 'verde'), { cuando: { u: -36 }, haz: 'vel', v: 28 }, { cuando: { u: 74 }, haz: 'vel', v: 45 }] }), K({ sentido: -1, u: 84, v: 26, vel: 26, plan: [{ cuando: { u: -56 }, haz: 'vel', v: 40 }] })],
        textos: { inicio: 'Obra con paso alterno. Tu semáforo está en rojo y un camión largo viene hacia ti.', 'A:verde': 'Verde. Pero el camión no ha salido todavía: te quedas donde estás.', 'K:sale': 'Ha salido entero.', 'A:entra': 'Ahora el paso está libre. Entras.', fin: 'El verde te da el turno, no te asegura que el paso esté vacío. Un camión largo y lento tarda más que el semáforo.' } },
      { n: 'Mal: verde, y entra', ok: false, espera: 'A:atras', cola: 3,
        actores: [A({ u: -120, v: 50, vel: 50, cede: false, tFrente: 2.6, tPeligro: 1.7, plan: [{ cuando: { t: 9.2 }, haz: 'vel', v: 24, suceso: 'verde' }, { cuando: { tras: 'A:deFrente' }, haz: 'para', ya: true, dec: 4, seg: 2 }, { haz: 'atras', m: 25, v: 9 }, { haz: 'para', ya: true }] }), K({ sentido: -1, u: 84, v: 26, vel: 26, tFrente: 2.6, plan: [{ cuando: { cerca: ['A', 24] }, haz: 'para', ya: true, hasta: { lejos: ['A', 30] }, suceso: 'clava' }] })],
        textos: { inicio: 'Obra con paso alterno. Tu semáforo está en rojo y un camión largo viene hacia ti.', 'A:verde': 'Verde. Arrancas sin mirar si el paso está vacío.', 'A:deFrente': 'El camión sigue dentro. Los dos frenáis, cara a cara.', 'A:atras': 'No cabéis. Te toca salir marcha atrás.', fin: 'Con esperar unos segundos bastaba. Antes de entrar, mira el tramo entero, no solo la luz.' } },
      { n: 'Otra ocasión: la curva lo esconde', ok: true, cola: 3,
        actores: [A({ u: -120, v: 50, vel: 50, plan: [marca({ t: 9.2 }, 'verde'), { cuando: { u: -36 }, haz: 'vel', v: 28 }] }), K({ sentido: -1, u: 113, v: 22, vel: 22, plan: [marca({ u: 43 }, 'asoma'), { cuando: { u: -56 }, haz: 'vel', v: 40 }] })],
        textos: { inicio: 'La misma obra. Esta vez no se ve venir a nadie.', 'A:verde': 'Verde. El final del tramo queda detrás de la curva y no sabes si está vacío. Esperas un momento.', 'K:asoma': 'Había un camión. Lo tapaba la curva.', 'K:sale': 'Ya ha salido.', 'A:entra': 'Entras tú.', fin: 'Si la obra acaba detrás de una curva, no puedes ver si está libre. Espera un poco y entra despacio, listo para parar.' } } ] },

  { id: 'CV-07', doc: 'CV-01', ...g, corto: 'La curva se cierra', titulo: 'Una curva que empieza suave y se cierra a mitad', dur: 22,
    via: { clase: 'convencional', vmax: 80, w: 3.4, arcen: 0.8, vista: 150, encuadre: 45, linea: [[Infinity, 'continua']], curvas: [{ u0: -95, u1: 25, radio: 150, lado: 'der', vision: 62, clot: 25 }, { u0: -5, u1: 75, radio: 62, lado: 'der', vision: 50, clot: 22, senal: false }] }, real: [{ que: 'talud', u0: -90, u1: 80, lado: 1, alto: 6, fuera: 1.8 }],
    norma: 'RGC arts. 29.1, 45 y 46.1.i', fuente: 'Norma; consejo habitual de conducción',
    mirada: { t: 3.6, pista: 'la barrera del fondo gira más de la cuenta', donde: { u: 30, der: -4.6 }, conflicto: 'No ves la salida de la curva: puede cerrarse, y puede venir alguien.', falsas: ['la pared de la derecha', 'la línea del borde'] },
    variantes: [
      { n: 'Bien: entra como si se cerrara', ok: true, cola: 4,
        actores: [A({ u: -130, v: 66, vel: 66, plan: [{ cuando: { u: -112 }, haz: 'vel', v: 46, suceso: 'frena1' }, marca({ u: 6 }, 'cierra'), { cuando: { u: 74 }, haz: 'vel', v: 66, suceso: 'sale2' }] }), C({ sentido: -1, u: 162, v: 46, vel: 46 })],
        textos: { inicio: 'Curva a la derecha. La pared no deja ver dónde acaba.', 'A:frena1': 'Frenas antes de entrar, con el coche aún recto.', 'A:cierra': 'Aquí se cierra. Como vas despacio, basta con girar un poco más.', 'A:sale2': 'Ves la salida, y ahora sí aceleras.', fin: 'Mientras no veas la salida, cuenta con que la curva se cierra. La velocidad se quita antes, no dentro.' } },
      { n: 'Mal: entra a la velocidad del principio', ok: false, espera: 'C:frenazo', cola: 5,
        actores: [A({ u: -130, v: 74, vel: 74, atento: false, plan: [marca({ u: -112 }, 'entra1'), marca({ u: 6 }, 'cierra'), { cuando: { u: 10 }, haz: 'carril', orilla: -1.75, dur: 1.7, int: false, cede: false, sigue: true, suceso: 'abre' }, { haz: 'frena', dec: 4.4, hasta: 34 }, { haz: 'carril', orilla: 0, dur: 1.4, int: false, cede: false }] }), C({ sentido: -1, u: 176, v: 46, vel: 46, tFrente: 2.6, tPeligro: 2 })],
        textos: { inicio: 'Curva a la derecha. La pared no deja ver dónde acaba.', 'A:entra1': 'Parece suave. Entras a 74.', 'A:cierra': 'Se cierra, y ya estás dentro.', 'C:frenazo': 'El coche se te abre al otro carril. C venía por ahí y frena a fondo.', fin: 'La primera mitad de la curva no te dice cómo es la segunda. A 46 cabías de sobra.' } } ] },

  { id: 'CV-08', doc: 'CV-03', ...g, corto: 'Dos curvas seguidas', titulo: 'Curvas en S: la primera sale bien y la segunda es al revés', dur: 22,
    via: { clase: 'convencional', vmax: 80, w: 3.3, arcen: 0.6, vista: 150, encuadre: 45, linea: [[Infinity, 'continua']], curvas: [{ u0: -80, u1: -8, radio: 62, lado: 'der', clot: 22, senal: false, cuneta: true }, { u0: 22, u1: 92, radio: 44, lado: 'izq', clot: 18, senal: false, cuneta: true }], senales: [{ tipo: 'P-14a', u: -132, s: 1 }, { tipo: 'P-14a', u: 150, s: -1 }] },
    norma: 'RGC arts. 45 y 46.1.i', fuente: 'Norma; consejo habitual de conducción',
    mirada: { t: 2, pista: 'la señal anuncia curvas, en plural', donde: { u: -132, der: 5.5 }, conflicto: 'Al salir de la primera ya estás entrando en la segunda.', falsas: ['la cuneta', 'el tramo recto del medio'] },
    variantes: [
      { n: 'Bien: mantiene la velocidad entre las dos', ok: true, cola: 4,
        actores: [A({ u: -165, v: 56, vel: 56, plan: [marca({ u: -140 }, 'lee2'), { cuando: { u: -112 }, haz: 'vel', v: 44, suceso: 'frena1' }, marca({ u: 0 }, 'medio'), { cuando: { u: 88 }, haz: 'vel', v: 56, suceso: 'sale2' }] })],
        textos: { inicio: 'Carretera de montaña. Señal de curvas peligrosas, la primera hacia la derecha.', 'A:lee2': 'Curvas, no curva: después de esta viene otra.', 'A:frena1': 'Eliges una velocidad que valga para las dos.', 'A:medio': 'Sales de la primera. En vez de acelerar, colocas el coche para la siguiente.', 'A:sale2': 'Pasada la segunda, aceleras.', fin: 'La primera curva solo es la mitad del trabajo. Lo que hagas al salir decide cómo entras en la otra.' } },
      { n: 'Mal: acelera al salir de la primera', ok: false, espera: 'A:saleVia', cola: 5.3,
        actores: [A({ u: -165, v: 56, vel: 56, saleVia: true, plan: [marca({ u: -140 }, 'lee2'), { cuando: { u: -112 }, haz: 'vel', v: 55, suceso: 'frena1' }, { cuando: { u: -34 }, haz: 'vel', v: 85, suceso: 'medio' }] })],
        textos: { inicio: 'Carretera de montaña. Señal de curvas peligrosas, la primera hacia la derecha.', 'A:lee2': 'Ves la señal y piensas en la primera.', 'A:frena1': 'Entras a 55, que para esa vale.', 'A:medio': 'Ha salido bien. Aceleras.', 'A:saleVia': 'La segunda va al revés y llegas pasado. A la cuneta.', fin: 'Acelerar entre dos curvas pegadas es entrar rápido en la segunda. La señal ya te lo decía.' } } ] },

  { id: 'CV-09', doc: 'CV-06', ...g, corto: 'Puente tras la curva', titulo: 'Detrás de la curva hay un puente donde solo cabe uno', dur: 34,
    via: { clase: 'convencional', vmax: 60, w: 3.3, arcen: 0.7, vista: 130, encuadre: 42, curva: { u0: -120, u1: -30, radio: 90, lado: 'der', vision: 72 }, estrecho: { u0: 0, u1: 36, ancho: 3.6, trans: 14, prioridad: 0, puente: true } },
    norma: 'RGC arts. 45, 46.1 y 60.1', fuente: 'Norma',
    mirada: { t: 6, pista: 'un autobús que ya está entrando en el puente', donde: 'K', conflicto: 'En el puente solo cabe uno, y él ha llegado primero.', falsas: ['los pretiles', 'el río'] },
    variantes: [
      { n: 'Bien: espera antes del puente', ok: true, cola: 4,
        actores: [A({ u: -150, v: 56, vel: 56, plan: [{ cuando: { u: -132 }, haz: 'vel', v: 38, suceso: 'frena1' }, { cuando: { u: -52 }, haz: 'para', u: -24, b: 2, hasta: { pasa: 'K' }, suceso: 've' }, { haz: 'vel', v: 40, suceso: 'entra1' }] }), K({ id: 'K', nombre: 'Autobús', tipo: 'bus', sentido: -1, u: 122, v: 34, vel: 34 })],
        textos: { inicio: 'La carretera entra en una curva y no se ve qué hay detrás.', 'A:frena1': 'Reduces antes: tienes que poder parar en lo que ves.', 'A:ve': 'Un puente de un solo carril, y el autobús ya está entrando. Te quedas fuera, a tu derecha.', 'A:entra1': 'Ha salido. Ahora pasas tú.', fin: 'Sin señales, pasa primero quien llega primero. Y hay que esperar donde el otro pueda salir.' } },
      { n: 'Mal: entra a la vez', ok: false, espera: 'A:deFrente', cola: 6,
        actores: [A({ u: -150, v: 56, vel: 56, cede: false, plan: [marca({ u: -132 }, 'frena1'), marca({ u: -46 }, 've')] }), K({ id: 'K', nombre: 'Autobús', tipo: 'bus', sentido: -1, u: 122, v: 34, vel: 34, cede: false })],
        textos: { inicio: 'La carretera entra en una curva y no se ve qué hay detrás.', 'A:frena1': 'Sigues a 56: «por aquí nunca viene nadie».', 'A:ve': 'Un puente estrecho y un autobús. Crees que te da tiempo.', 'A:deFrente': 'Os quedáis cara a cara, encima del puente.', fin: 'Uno tiene que salir marcha atrás, y detrás del autobús ya habrá cola. Esperar eran diez segundos.' } } ] },

  { id: 'CV-10', doc: 'CV-09', ...g, corto: 'Los árboles engañan', titulo: 'De noche, los árboles siguen rectos y la carretera gira', dur: 20, ambiente: 'noche', luces: 'largas',
    via: { clase: 'convencional', vmax: 80, w: 3.4, arcen: 0.8, vista: 190, encuadre: 45, linea: [[Infinity, 'continua']], curva: { u0: 0, u1: 120, radio: 85, lado: 'izq', clot: 14, cuneta: true }, obstaculos: ARBOLES_RECTOS, sinPlantas: [[-120, 130, 5, 60]] }, caminoRecto: { u: 14, radio: 85, der: 0.8, ancho: 6, largo: 74 },
    norma: 'RGC arts. 45, 46.1.i y 100', fuente: 'Norma; consejo habitual de conducción',
    mirada: { t: 3, pista: 'los paneles azules con flechas', donde: { u: 30, der: 6 }, conflicto: 'La carretera gira a la izquierda. Lo que sigue recto es un camino de tierra.', falsas: ['la fila de troncos', 'el camino claro del fondo'] },
    variantes: [
      { n: 'Bien: sigue la línea y los paneles', ok: true, cola: 4,
        actores: [A({ u: -125, v: 72, vel: 72, luz: 'largas', plan: [marca({ u: -84 }, 'duda'), { cuando: { u: -62 }, haz: 'vel', v: 48, suceso: 'mira2' }, { cuando: { u: 100 }, haz: 'vel', v: 66, suceso: 'sale2' }] })],
        textos: { inicio: 'De noche, sin nadie. Los faros alumbran dos filas de árboles que siguen rectas.', 'A:duda': 'Los árboles dicen recto. La señal y los paneles, curva a la izquierda.', 'A:mira2': 'Haces caso a la línea y a los paneles, y frenas antes.', 'A:sale2': 'Curva pasada.', fin: 'De noche, la carretera es la línea pintada. Los árboles, las luces lejanas o un camino pueden ir por otro sitio.' } },
      { n: 'Mal: sigue a los árboles', ok: false, espera: 'A:saleVia', cola: 5,
        actores: [A({ u: -125, v: 78, vel: 78, luz: 'largas', saleVia: { u: 14, lado: 'der' }, plan: [marca({ u: -84 }, 'duda'), marca({ u: -40 }, 'mira2')] })],
        textos: { inicio: 'De noche, sin nadie. Los faros alumbran dos filas de árboles que siguen rectas.', 'A:duda': 'Todo parece recto.', 'A:mira2': 'Vas mirando al fondo, hacia los troncos.', 'A:saleVia': 'La carretera ha girado y tú no.', fin: 'Había una señal, paneles y una línea en el borde. Mirando a los árboles no viste nada de eso.' } } ] },

  { id: 'CV-11', doc: 'RA-02', ...g, corto: 'El apero barre atrás', titulo: 'El tractor gira y lo que lleva detrás se abre hacia ti', dur: 26,
    via: { ...CONV, vmax: 70, linea: [[8, 'continua'], [36, 'discontinua'], [1e9, 'continua']], obstaculos: [...naranjos(-60, 10, -29, -11), ...naranjos(40, 96, -29, -11)], sinPlantas: [[-70, 105, 5, 60]] }, real: [{ que: 'camino', u: 25, lado: 1, ancho: 6, largo: 60, radio: 8 }],
    norma: 'RGC arts. 54.1, 74.1 y 84.1', fuente: 'Norma; consejo de seguridad',
    mirada: { t: 6.4, pista: 'los hierros que sobresalen detrás del tractor', donde: 'T', conflicto: 'Cuando el tractor gira a la derecha, la punta de atrás se va a la izquierda.', falsas: ['las ruedas que ya salen de la carretera', 'los naranjos'] },
    variantes: [
      { n: 'Bien: espera a que salga entero', ok: true, cola: 4,
        actores: [A({ u: -150, v: 62, vel: 62, distancia: 1.8, plan: [{ cuando: { t: 3.6 }, haz: 'vel', v: 34, suceso: 've' }, { cuando: { u: -34 }, haz: 'para', u: -1, b: 1.8, hasta: { tras: 'T:gira', mas: 6.5 }, suceso: 'espera2' }, { haz: 'vel', v: 60, suceso: 'pasa2' }] }), TA({ u: -50, v: 24, vel: 24, plan: [luces({ t: 2.4 }, 'der', 'avisa2'), { cuando: { u: 2 }, haz: 'vel', v: 11 }, { cuando: { u: 18.4 }, haz: 'gira', lado: 'der', radio: 6.6, largo: 50, suceso: 'gira' }] })],
        textos: { inicio: 'Alcanzas a un tractor con un apero ancho detrás.', 'T:avisa2': 'Intermitente a la derecha: va a su parcela.', 'A:ve': 'Aflojas y le dejas mucho sitio.', 'A:espera2': 'Va casi parado. Tú también, bastante atrás.', 'T:gira': 'Las ruedas ya salen. Pero mira los hierros: al girar, se van hacia la izquierda.', 'A:pasa2': 'Ha salido entero. Sigues.', fin: 'Con un tractor, lo último que sale es lo más peligroso. Hasta que no esté fuera el apero, no hay sitio.' } },
      { n: 'Mal: pasa en cuanto salen las ruedas', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -150, v: 62, vel: 62, distancia: 1, atento: false, plan: [{ cuando: { t: 3.6 }, haz: 'vel', v: 40, suceso: 've' }, { cuando: { cerca: ['T', 24] }, haz: 'vel', v: 24 }, { cuando: { cerca: ['T', 17] }, haz: 'vel', v: 11 }, { cuando: { tras: 'T:gira', mas: 0.9 }, haz: 'vel', v: 40, suceso: 'pasa2' }, { haz: 'carril', orilla: -0.7, dur: 1.4, int: false, cede: false }] }), TA({ u: -50, v: 24, vel: 24, plan: [luces({ t: 2.4 }, 'der', 'avisa2'), { cuando: { u: 2 }, haz: 'vel', v: 11 }, { cuando: { u: 18.4 }, haz: 'gira', lado: 'der', radio: 6.6, largo: 50, suceso: 'gira' }] })],
        textos: { inicio: 'Alcanzas a un tractor con un apero ancho detrás.', 'T:avisa2': 'Intermitente a la derecha: va a su parcela.', 'A:ve': 'Aflojas, pero te acercas mucho.', 'T:gira': 'Empieza a girar.', 'A:pasa2': '«Ya sale.» Aceleras por el hueco de la izquierda.', choque: 'El apero se abre y te da en el costado.', fin: 'El tractor se iba, pero su parte de atrás venía. Dos segundos más y pasabas sin tocarlo.' } } ] },

  { id: 'CV-12', doc: 'RA-06', ...g, corto: 'Barro en la curva', titulo: 'Barro de las ruedas de un tractor justo antes de una curva', dur: 20,
    via: { clase: 'convencional', vmax: 70, w: 3.4, arcen: 0.8, vista: 150, encuadre: 42, linea: [[Infinity, 'continua']], curva: { u0: 0, u1: 90, radio: 80, lado: 'izq', clot: 18, cuneta: true } }, barro: { u0: -42, u1: 40, der: 1.7 }, real: [{ que: 'camino', u: -46, lado: 1, ancho: 5, largo: 60, radio: 6 }],
    norma: 'RGC arts. 5.1, 45 y 46.1', fuente: 'Norma; consejo habitual de conducción',
    mirada: { t: 2.2, pista: 'rodadas marrones que salen de un camino', donde: { u: -36, der: 1.75 }, conflicto: 'El barro agarra mucho menos que el asfalto, y la curva empieza ahí.', falsas: ['la cuneta', 'el camino de tierra'] },
    variantes: [
      { n: 'Bien: frena antes del barro', ok: true, cola: 4,
        actores: [A({ u: -128, v: 66, vel: 66, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 38, suceso: 've' }, marca({ u: -38 }, 'pisa2'), { cuando: { u: 82 }, haz: 'vel', v: 62, suceso: 'sale2' }] })],
        textos: { inicio: 'Ha llovido y hay parcelas a los lados. De un camino salen rodadas marrones.', 'A:ve': 'Barro. Frenas ahora, sobre asfalto limpio.', 'A:pisa2': 'Encima del barro, nada brusco: ni freno, ni volantazo.', 'A:sale2': 'Asfalto limpio. Sigues.', fin: 'Se frena antes de la mancha, no encima. Quien ensucia la carretera tiene que limpiarla, pero tú llegas antes.' } },
      { n: 'Mal: frena encima, ya en la curva', ok: false, espera: 'A:saleVia', cola: 5,
        actores: [A({ u: -128, v: 66, vel: 66, goma: 0.38, saleVia: true, plan: [marca({ t: 1.4 }, 've'), marca({ u: -38 }, 'pisa2'), { cuando: { u: -8 }, haz: 'frena', dec: 1.1, hasta: 40, suceso: 'clava' }] })],
        textos: { inicio: 'Ha llovido y hay parcelas a los lados. De un camino salen rodadas marrones.', 'A:ve': '«Está un poco sucio.» Sigues a 66.', 'A:pisa2': 'Las ruedas pisan barro.', 'A:clava': 'Llega la curva y frenas encima.', 'A:saleVia': 'El coche no gira: sigue recto.', fin: 'Con barro en las ruedas, girar y frenar a la vez es pedir demasiado. A 38 pasabas.' } } ] },

  { id: 'CV-13', doc: 'RA-07', ...g, corto: 'Entras en la finca', titulo: 'Giras hacia una finca y alguien camina por el arcén', dur: 30,
    via: { ...CONV, vmax: 70, vista: 140, arcen: 1.6, linea: [[1e9, 'discontinua']], obstaculos: [...naranjos(-60, 14, -29, -11), ...naranjos(44, 96, -29, -11)], sinPlantas: [[-70, 105, 5, 60]] }, real: [{ que: 'camino', u: 30, lado: 1, ancho: 5.5, largo: 60, radio: 7 }],
    norma: 'RGC arts. 65.1.c, 74.1 y 122.1', fuente: 'Norma',
    mirada: { t: 5, pista: 'alguien andando por el arcén, hacia ti', donde: 'P', conflicto: 'Vas a cruzarle el camino justo cuando llegue a la entrada.', falsas: ['el coche de detrás', 'los naranjos'] },
    variantes: [
      { n: 'Bien: le deja pasar y entra', ok: true, cola: 4,
        actores: [A({ u: -110, v: 62, vel: 62, plan: [luces({ u: -62 }, 'der', 'avisa2'), { cuando: { u: -48 }, haz: 'vel', v: 20, suceso: 'frena1' }, { cuando: { u: 4 }, haz: 'para', u: 20.5, b: 1.8, luz: 'der', hasta: { tras: 'A:cede', mas: 14 }, suceso: 'cede' }, { haz: 'vel', v: 14 }, { haz: 'gira', lado: 'der', radio: 7.4, largo: 40, suceso: 'gira' }] }), D13({}), PF()],
        textos: { inicio: 'Vas a entrar en una finca, a la derecha.', 'A:avisa2': 'Intermitente con tiempo: el de detrás tiene que saberlo.', 'A:frena1': 'Reduces. Por el arcén viene una persona andando.', 'A:cede': 'Vas a cruzar el arcén por donde camina ella. Pasa primero.', 'A:gira': 'Ya ha pasado. Miras otra vez el arcén, también hacia atrás, y entras.', fin: 'Si para girar cruzas un arcén por el que va gente a pie, les cedes el paso. Aunque no haya paso de peatones.' } },
      { n: 'Mal: gira por delante de ella', ok: false, espera: 'D:ve', cola: 5,
        actores: [A({ u: -110, v: 62, vel: 62, atento: false, plan: [luces({ u: -62 }, 'der', 'avisa2'), { cuando: { u: -48 }, haz: 'vel', v: 20, suceso: 'frena1' }, { cuando: { u: 22.6 }, haz: 'gira', lado: 'der', radio: 7.4, largo: 40, suceso: 'gira' }] }), D13({ plan: [marca({ tras: 'A:gira', mas: 1 }, 've')] }), PF({ para: true })],
        textos: { inicio: 'Vas a entrar en una finca, a la derecha.', 'A:avisa2': 'Intermitente con tiempo.', 'A:frena1': 'Reduces, pendiente del coche de detrás.', 'A:gira': 'Giras. A ella ni la has visto.', 'D:ve': 'Ella se para en seco. Le pasas por delante.', fin: 'Mirabas al espejo y a la entrada. El arcén también se cruza, y por él iba alguien con preferencia.' } },
      { n: 'Otra ocasión: viene una bici por detrás', ok: true, cola: 4,
        actores: [A({ u: -110, v: 62, vel: 62, plan: [luces({ u: -62 }, 'der', 'avisa2'), { cuando: { u: -48 }, haz: 'vel', v: 20, suceso: 'frena1' }, { cuando: { u: 4 }, haz: 'para', u: 20.5, b: 1.8, luz: 'der', hasta: { pasa: 'P' }, suceso: 'cede' }, { haz: 'vel', v: 14 }, { haz: 'gira', lado: 'der', radio: 7.4, largo: 40, suceso: 'gira' }] }), D13({ u: -200, v: 50, vel: 50, orilla: -0.55 }), { id: 'P', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, carril: 'arcen', u: -119, v: 26, vel: 26, atento: false }],
        textos: { inicio: 'La misma entrada. Acabas de pasar a una bici.', 'A:avisa2': 'Intermitente.', 'A:frena1': 'Reduces y buscas la bici en el espejo derecho: viene por el arcén.', 'A:cede': 'Si giras ahora, le cierras el paso. Esperas.', 'A:gira': 'Ha pasado. Entras.', fin: 'La bici que has dejado atrás te alcanza en cuanto frenas para girar. Cuenta con ella antes de mover el volante.' } } ] },

  { id: 'CV-14', doc: 'PR-01', ...g, corto: 'La segunda entrega', titulo: 'Has descargado media furgoneta: lo que queda ya no está sujeto', dur: 24, cerca: 30, cargaLado: { de: 'A', mu: 0.35, hueco: 0.6, desde: 1 },
    via: { clase: 'calle', carriles: 1, vista: 70, encuadre: 26, aparca: [{ u0: -58, u1: -16 }] },
    norma: 'RGC art. 14.1', fuente: 'Norma; consejo de seguridad laboral',
    mirada: { t: 2, pista: 'una caja de herramientas suelta, con hueco delante', donde: 'A', conflicto: 'Al primer frenazo se va hacia delante.', falsas: ['el coche aparcado', 'el semáforo del fondo'] },
    variantes: [
      { n: 'Bien: la sujeta antes de arrancar', ok: true, cola: 4, admite: ['frenazo'], cargaLado: { atada: true },
        actores: [FU({ u: -46, carril: 'aparca', v: 0, vel: 0, plan: [marca({ t: 2.6 }, 'sujeta'), luces({ t: 5 }, 'izq'), { cuando: { t: 8 }, haz: 'vel', v: 30, suceso: 'sale2' }, { haz: 'carril', a: 1, cede: false, avisa: 0 }, { cuando: { u: 6 }, haz: 'frena', dec: 5.2, hasta: 0, suceso: 'frena1' }, { haz: 'para', ya: true, seg: 2 }, { haz: 'vel', v: 28 }] }), NINO(), B14([])],
        textos: { inicio: 'Primera entrega hecha. La caja de herramientas iba encajada entre los paquetes, y ahora tiene un hueco delante.', 'A:sujeta': 'Antes de arrancar le pasas la cinta y la aprietas.', 'A:sale2': 'Intermitente y sales.', 'A:frena1': 'Un niño se asoma a por su balón. Frenas fuerte.', fin: 'La caja no se ha movido. Cada vez que descargas, la carga cambia: se mira otra vez, no solo por la mañana.' } },
      { n: 'Mal: «son dos calles»', ok: false, espera: 'B:golpe', cola: 4,
        actores: [FU({ u: -46, carril: 'aparca', v: 0, vel: 0, plan: [marca({ t: 2.6 }, 'sujeta'), luces({ t: 5 }, 'izq'), { cuando: { t: 8 }, haz: 'vel', v: 30, suceso: 'sale2' }, { haz: 'carril', a: 1, cede: false, avisa: 0 }, { cuando: { u: 6 }, haz: 'frena', dec: 5.2, hasta: 0, suceso: 'frena1' }, { haz: 'para', ya: true, seg: 2 }, { haz: 'vel', v: 28 }] }), NINO(), B14([marca({ tras: 'A:frena1', mas: 0.8 }, 'golpe')])],
        textos: { inicio: 'Primera entrega hecha. La caja de herramientas iba encajada entre los paquetes, y ahora tiene un hueco delante.', 'A:sujeta': '«Son dos calles.» Arrancas sin tocarla.', 'A:sale2': 'Intermitente y sales.', 'A:frena1': 'Un niño se asoma a por su balón. Frenas fuerte.', 'B:golpe': 'La furgoneta para, pero la caja no: golpe contra la mampara.', fin: 'Sin mampara te habría dado en la espalda. Volver a poner la cinta son treinta segundos.' } } ] },
];
