// escenas_solbajo.js — las 10 escenas del grupo «Sol bajo y brillos» (SB-01 a SB-10). Se entienden mejor desde dentro (desdeDentro).
// solAz: rumbo del sol en el plano (0 = este, 90 = norte, 180 = oeste). real: [{ que: 'sol' }] pinta el disco del sol y hace que deslumbre siempre.
// solAtras: el sol da también en los espejos. brillo: el sol rebota en un cristal y deslumbra desde ahí ({ de: actor, dx, z } o { x, y, z }).
// Entre «Bien» y «Mal» la calle, la gente y los metros que se ven son los mismos (veA / alcance): cambia lo que hace quien conduce.
// Ya había tres casos de sol (NO-08, RU-11 y RC-07): estos son otros.
// Normas miradas en el texto consolidado del BOE: RGC 45, 46.1, 54.1, 56.3, 65.1, 74, 84.1, 87.1, 95.6, 102.3. Los metros son orientativos. Textos propios. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, OSCURO = 0x22242a;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3;
const v = k => ({ llega: k, linea: k, cruza: k, giro: Math.min(k, 20), sale: k });
const tu = { id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL };
const A = (dLin, x = {}, ruta = {}) => ({ ...tu, dLin, ruta: { entra: OESTE, cEnt: 0, ...ruta }, ...x });
const Ac = x => ({ ...tu, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const aparca = (id, tipo, color, brazo, a, sentido = 'llega') => ({ id, nombre: tipo === 'furgo' ? 'Furgoneta aparcada' : 'Coche aparcado', tipo, color, faros: 'no', ruta: { fijo: { brazo, a, b: (sentido === 'sale' ? -1 : 1) * (tipo === 'furgo' ? 6.25 : 6.35), sentido } } });
const S13 = q => [{ tipo: 'S-13', q, d: -0.3 }, { tipo: 'S-13', q, d: -4.5, sale: true }];
const LINEA = (brazo, a0 = 19, a1 = 58) => [{ tipo: 'linea', brazo, a0, a1 }, { tipo: 'linea', brazo, lado: 'sale', a0, a1 }];
const AVENIDA = { forma: 'cruz', carriles: { eo: 2, ns: 1 }, flechas: false, senal: ['', 'ceda', '', 'ceda'] };
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const CONV = { clase: 'convencional', vmax: 90, vista: 140 };
const sol = (az, el = 7) => ({ solAz: az, real: [{ que: 'sol', az, el }] });
const g = { grupo: 'solbajo', yo: 'A', desdeDentro: true };

const anda = (id, nombre, modelo, color, dLin, hasta, x = {}) => ({ id, nombre, tipo: 'peaton', modelo, color, dLin, v0: 0, mira: false, atento: false, vel: { anda: 4.6 }, paraEn: [{ dLin: 0.3, hasta }], ruta: { cruza: OESTE, lado: 'izq', llega: 'frente', sigue: 'frente', antes: 4, a: id === 'Q' ? 11.7 : 9.6 }, ...x });
const SB01 = [aparca('K1', 'turismo', GRIS, OESTE, 24), aparca('K2', 'turismo', VERDE, OESTE, 31), aparca('K3', 'furgo', BLANCO, OESTE, 24, 'sale')];
const TRES = { ciclo: [{ dur: 13, verde: [NORTE, SUR] }, { dur: 14, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2 };
const cruza2 = [{ id: 'C', nombre: 'C, autobús', tipo: 'bus', color: NARANJA, dLin: 58, vel: v(30), ruta: { entra: SUR } }];
const ARBOLES = [1, -1].flatMap(l => [-120, -106, -93, -79, -66, -52, -39, -25, -12, 2, 15, 29, 42, 56, 69, 83, 96].map((u, i) => ({ tipo: 'arbol', u: u + (l > 0 ? 0 : 6), lado: l, fuera: 1.4 + (i % 3) * 0.4, id: 'ar' + l + i, especie: 'chopo' })));

export const GRUPOS_SOLBAJO = [{ id: 'solbajo', nombre: 'Sol bajo y brillos' }];
export const ESCENAS_SOLBAJO = [
  { id: 'SB-01', ...g, corto: 'Amanecer en el paso', titulo: 'Amanece justo al final de la calle, y hay un paso de peatones', dur: 28, ambiente: 'amanecer', ...sol(1), cruce: { ...AVENIDA, pasos: [OESTE] }, marcas: LINEA(OESTE), senales: [...S13(OESTE)], golpe: 'Atropello', cristal: { pelicula: 0.35 },
    norma: 'RGC arts. 45, 46.1.b, 65.1.a y 102.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a ver el paso vacío', ok: true,
        actores: [A(54, { vel: v(24), veA: 13, hastaAcera: true, paraEn: [{ dLin: 0.6, desde: 6, hasta: 15.8 }], avisos: [{ t: 1.2, suceso: 'sol' }, { t: 13.2, suceso: 'espera1' }] }), anda('P', 'Una madre', 'adulto2', NARANJA, 0.6, 1.4), anda('Q', 'Su hijo', 'nino', OSCURO, 1.4, 4.6, { vel: { anda: 5.4 } }), ...SB01],
        textos: { inicio: 'Primera hora, camino del cole. El sol acaba de salir, justo al final de la calle.', 'A:sol': 'A baja el parasol y la velocidad: el paso está debajo del resplandor.', 'P:entra': 'Una mujer cruza. Es solo una sombra.', 'Q:entra': 'Y detrás viene su hijo, más bajito. A ese casi no se le ve.', 'A:espera1': 'A no arranca al pasar la primera. Espera hasta ver el paso vacío.', fin: 'Con el sol de cara, haz las cosas en dos tiempos: párate y, antes de arrancar, busca al segundo.' } },
      { n: 'Mal: pasa uno y arranca', ok: false, espera: 'choque',
        actores: [A(54, { vel: { ...v(24), sale: 30 }, veA: [[0, 13], [9.3, 0.5]], avisos: [{ t: 1.2, suceso: 'sol' }, { t: 9.4, suceso: 'arranca' }] }), anda('P', 'Una madre', 'adulto2', NARANJA, 0.6, 1.4), anda('Q', 'Su hijo', 'nino', OSCURO, 1.4, 4.6, { vel: { anda: 5.4 } }), ...SB01],
        textos: { inicio: 'La misma calle y el mismo sol.', 'A:sol': 'A baja la velocidad. Hasta aquí, bien.', 'P:entra': 'Ve a la mujer y se para.', 'A:arranca': 'La mujer ya ha pasado. A cree que está libre y arranca.', choque: 'Detrás venía el niño, dentro del resplandor.', fin: 'Parar no basta. Con el sol de cara, el paso está vacío cuando lo ves vacío, no cuando ha pasado uno.' } } ] },
  { id: 'SB-02', ...g, corto: 'Sol tras el semáforo', titulo: 'El sol está detrás del semáforo y no se ve de qué color está', dur: 34, ambiente: 'atardecer', ...sol(9, 6), cruce: { forma: 'cruz', carriles: { eo: 2, ns: 1 }, flechas: false, semaforo: TRES }, golpe: 'Choque en el cruce', cristal: { pelicula: 0.4 },
    norma: 'RGC arts. 56.3, 46.1.j y 102.3; anexo I, apartado 4', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: si no lo ves, está en rojo', ok: true,
        actores: [A(24, { vel: v(26), avisos: [{ t: 2, suceso: 'nove' }] }), ...cruza2],
        textos: { inicio: 'Última hora de la tarde. El sol está justo detrás del semáforo.', 'A:nove': 'No se ve qué luz está encendida. A hace como si estuviera en rojo: frena.', 'A:para': 'Se para en la línea y busca otras pistas: el semáforo pequeño de su lado, el de enfrente, los demás coches.', 'C:entra': 'Los de la otra calle están pasando: el suyo está en rojo.', 'A:entra': 'El semáforo pequeño se pone en verde, y los otros se han parado. Ahora sí.', fin: 'Un semáforo que no ves no está en verde: está sin saber. Haz sombra con la mano o el parasol y acércate despacio.' } },
      { n: 'Mal: «creo que está verde»', ok: false, espera: 'choque',
        actores: [A(95, { saltaRojo: true, atento: false, cede: false, vel: v(46), avisos: [{ t: 2, suceso: 'nove' }] }), ...cruza2],
        textos: { inicio: 'El mismo cruce y el mismo sol.', 'A:nove': 'No ve la luz. «La última vez que miré estaba verde.»', choque: 'Estaba en rojo. El autobús pasaba con su luz en verde.', fin: 'No haberlo visto no es una excusa. Si dudas, frena: que te pite el de atrás sale mucho más barato.' } } ] },
  { id: 'SB-03', ...g, corto: 'Salida del túnel', titulo: 'Sales del túnel y tienes el sol de frente', dur: 26, ambiente: 'atardecer', ...sol(0), via: { ...CONV, vmax: 80, vista: 150, arcen: 1.2, tunel: { u0: -150, u1: 6 } },
    norma: 'RGC arts. 45, 46.1.h, 46.1.j y 102.3', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: frena antes de la boca', ok: true, cola: 4, cristal: { pelicula: 0.35 },
        actores: [Ac({ u: -140, v: 76, vel: 76, alcance: 38, plan: [{ cuando: { t: 1.3 }, haz: 'vel', v: 44, suceso: 'boca' }, marca({ u: 8 }, 'sol'), marca({ cerca: ['B', 38] }, 've')] }), { id: 'B', nombre: 'Tractor', tipo: 'tractor', color: ROJO, u: 20, v: 16, vel: 16 }],
        textos: { inicio: 'Dentro del túnel se ve bien. Al fondo, la boca es un cuadrado blanco.', 'A:boca': 'Si la boca se ve blanca, al salir no vas a ver nada. A frena dentro, poco a poco.', 'A:sol': 'Fuera. El sol, de frente.', 'A:ve': 'Un tractor muy lento, a menos de cuarenta metros. Le da tiempo de sobra.', fin: 'Los ojos tardan unos segundos en acostumbrarse, a la entrada y a la salida. Esos segundos hay que pasarlos despacio.' } },
      { n: 'Mal: acelera hacia la luz', ok: false, espera: 'choque', cola: 5, cristal: { pelicula: 0.35 },
        actores: [Ac({ u: -140, v: 82, vel: 82, exceso: true, alcance: 38, reac: 1.2, plan: [marca({ t: 1.3 }, 'boca'), marca({ u: 8 }, 'sol')] }), { id: 'B', nombre: 'Tractor', tipo: 'tractor', color: ROJO, u: 20, v: 16, vel: 16 }],
        textos: { inicio: 'El mismo túnel. A va a 82.', 'A:boca': 'Ya se ve la salida, así que no levanta el pie.', 'A:sol': 'Fuera. El sol le da en la cara, y no ve nada.', choque: 'Había un tractor saliendo del resplandor.', fin: 'A 82, dos segundos deslumbrado son 45 metros. Y no sabes qué hay al otro lado de la boca.' } } ] },
  { id: 'SB-04', ...g, corto: 'Suelo que brilla', titulo: 'Asfalto mojado al atardecer: el suelo brilla más que el cielo', dur: 26, ambiente: 'atardecer', ...sol(0, 6), via: { clase: 'autovia', vmax: 120, vista: 160, firme: 'mojado' }, golpe: 'Golpe lateral',
    norma: 'RGC arts. 45, 46.1.g, 46.1.j y 74.2', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: no va al lado de nadie', ok: true, cola: 4, cristal: { agua: 0.12, pelicula: 0.35 },
        actores: [Ac({ u: -140, v: 96, vel: 96, plan: [marca({ t: 1.4 }, 'lineas'), { cuando: { t: 3.6 }, haz: 'vel', v: 78, suceso: 'atras1' }, { haz: 'carril', orilla: 0.35, int: false, dur: 3 }, marca({ lejos: ['B', 30] }, 'borde')] }), { id: 'B', nombre: 'B', tipo: 'furgo', color: BLANCO, carril: 2, u: -133, v: 98, vel: 97 }],
        textos: { inicio: 'Acaba de llover y sale el sol, muy bajo. El asfalto brilla como un espejo.', 'A:lineas': 'Las líneas han desaparecido. Y a la izquierda lleva una furgoneta, a la par.', 'A:atras1': 'Levanta el pie y la deja irse. Así, si uno de los dos se tuerce, no hay nadie al lado.', 'A:borde': 'Se guía por el borde derecho y la barrera, no por las líneas.', fin: 'Si no ves las líneas, el de al lado tampoco. Menos velocidad y nadie a tu altura.' } },
      { n: 'Mal: a la par y a ojo', ok: false, espera: 'choque', cola: 5, cristal: { agua: 0.12, pelicula: 0.35 },
        actores: [Ac({ u: -140, v: 96, vel: 97, plan: [marca({ t: 1.4 }, 'lineas'), { cuando: { t: 4.2 }, haz: 'carril', orilla: -1.75, int: false, dur: 4.5, cede: false, suceso: 'tuerce' }] }), { id: 'B', nombre: 'B', tipo: 'furgo', color: BLANCO, carril: 2, u: -140.5, v: 97, vel: 97, atento: false, plan: [{ cuando: { t: 4.6 }, haz: 'carril', orilla: 0.35, int: false, dur: 4, cede: false }] }],
        textos: { inicio: 'La misma autovía, el mismo brillo y la misma furgoneta al lado.', 'A:lineas': 'No se ven las líneas. A sigue a la par: «voy recto».', 'A:tuerce': 'Sin líneas nadie va recto. A se va un poco a la izquierda, y la furgoneta, un poco a la derecha.', choque: 'Se tocan.', fin: 'Ninguno de los dos quería cambiar de carril. Ir al lado de otro sin ver las líneas es jugar a adivinar.' } } ] },
  { id: 'SB-05', ...g, corto: 'El sol, al otro', titulo: 'Tú ves bien. El que viene de frente lleva el sol en la cara', dur: 24, ambiente: 'atardecer', ...sol(181), cruce: { ...AVENIDA }, golpe: 'Choque en el cruce',
    norma: 'RGC arts. 3.1, 46.1.h y 74.1', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: no se fía', ok: true,
        actores: [A(82, { vel: v(46), ordenes: [{ en: -44, v: 24 }, { en: 14, v: 46 }], ignora: ['C'], avisos: [{ t: 1.7, suceso: 'sombra' }] }, { cEnt: 0 }), C({ dLin: 38, atento: false, ignora: ['A'], vel: { llega: 30, linea: 20, cruza: 18, giro: 17, sale: 30 }, ruta: { entra: ESTE, cEnt: 0, gira: 'izq' } })],
        textos: { inicio: 'A lleva el sol a la espalda y ve de maravilla. C viene de frente con el intermitente puesto.', 'A:sombra': 'A ve su propia sombra, larga, por delante. Eso quiere decir que a C le da el sol en la cara.', 'C:gira': 'C no lo ha visto, y gira. A ya había levantado el pie.', 'C:sale': 'Pasa por delante sin que ocurra nada.', fin: 'Si tu sombra apunta al que viene, él no te ve. Luces encendidas, menos velocidad y el pie encima del freno.' } },
      { n: 'Mal: «tengo prioridad»', ok: false, espera: 'choque',
        actores: [A(82, { vel: v(48), ignora: ['C'], avisos: [{ t: 1.7, suceso: 'sombra' }] }, { cEnt: 0 }), C({ dLin: 38, atento: false, ignora: ['A'], vel: { llega: 30, linea: 20, cruza: 18, giro: 17, sale: 30 }, ruta: { entra: ESTE, cEnt: 0, gira: 'izq' } })],
        textos: { inicio: 'La misma calle, a la misma hora. C hace exactamente lo mismo.', 'A:sombra': '«Lo veo perfectamente, y tengo prioridad.» A sigue a 48.', 'C:gira': 'C solo ve sol. Cree que no viene nadie y gira.', choque: 'A tenía razón… y un golpe.', fin: 'La culpa es de C: tenía que ceder el paso. Pero el golpe lo podían evitar los dos.' } } ] },
  { id: 'SB-06', ...g, corto: 'Sol en el retrovisor', titulo: 'El sol, por el retrovisor: no ves la moto que viene detrás', dur: 24, ambiente: 'atardecer', ...sol(180, 6), solAtras: true, sel: 'A', via: { clase: 'calle', carriles: 2, vmax: 50, vista: 100 }, golpe: 'Choque con una moto',
    norma: 'RGC arts. 74.2, 84.1 y 46.1.j', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: espera y gira la cabeza', ok: true, cola: 4,
        actores: [Ac({ u: -84, v: 40, vel: 40, plan: [marca({ t: 1.4 }, 'espejo'), { cuando: { t: 3 }, haz: 'vel', v: 20, suceso: 'afloja1' }, { cuando: { pasa: 'M' }, haz: 'carril', a: 2, avisa: 1.6, dur: 2.6, suceso: 'cambia' }, { haz: 'vel', v: 38 }] }), { id: 'F', nombre: 'Furgoneta en doble fila', tipo: 'furgo', color: BLANCO, u: 36, parado: true, luz: 'emerg' }, { id: 'M', nombre: 'Moto', tipo: 'moto', color: OSCURO, carril: 2, u: -106, v: 50, vel: 50, reac: 1.1 }],
        textos: { inicio: 'El sol se pone justo detrás. Hay una furgoneta en doble fila y A tiene que cambiar de carril.', 'A:espejo': 'El espejo izquierdo es un foco: no se ve nada en él.', 'A:afloja1': 'Que no se vea nada no quiere decir que no haya nadie. Afloja y mira por encima del hombro.', 'A:cambia': 'Era una moto. Ya ha pasado: intermitente, otra mirada y se cambia.', fin: 'Si el sol te ciega un espejo, gana tiempo: afloja, avisa antes y gira la cabeza. Mover un poco la cabeza también cambia el reflejo.' } },
      { n: 'Mal: «no veo a nadie»', ok: false, espera: 'choque', cola: 5,
        actores: [Ac({ u: -84, v: 40, vel: 40, plan: [marca({ t: 1.4 }, 'espejo'), { cuando: { t: 4.6 }, haz: 'carril', a: 2, cede: false, avisa: 0.6, dur: 2.2, suceso: 'cambia' }] }), { id: 'F', nombre: 'Furgoneta en doble fila', tipo: 'furgo', color: BLANCO, u: 36, parado: true, luz: 'emerg' }, { id: 'M', nombre: 'Moto', tipo: 'moto', color: OSCURO, carril: 2, u: -106, v: 50, vel: 50, reac: 1.1 }],
        textos: { inicio: 'El mismo sol a la espalda y la misma furgoneta en doble fila.', 'A:espejo': 'Mira el espejo un momento. Solo ve luz: «no veo a nadie».', 'A:cambia': 'Intermitente y volante a la vez.', choque: 'La moto venía dentro de esa luz.', fin: '«No veo a nadie» puede ser «no hay nadie» o «no veo». Antes de moverte, tienes que saber cuál de las dos.' } } ] },
  { id: 'SB-07', ...g, corto: 'Sol entre los árboles', titulo: 'Sol entre los árboles: luz y sombra a golpes', dur: 26, ambiente: 'atardecer', solAz: 62, via: { ...CONV, vista: 140, arcen: 0.6, obstaculos: ARBOLES }, cristal: { pelicula: 0.7, sucio: 0.15 }, golpe: 'Choque con un ciclista',
    norma: 'RGC arts. 45, 46.1.f y 85.4', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: afloja antes de la sombra', ok: true, cola: 5,
        actores: [Ac({ u: -138, v: 78, vel: 78, alcance: 34, plan: [{ cuando: { t: 1.3 }, haz: 'vel', v: 48, suceso: 'golpes' }, marca({ cerca: ['B', 34] }, 've'), { cuando: { pasa: 'C' }, haz: 'adelanta', a: 'B', lateral: 1.8, vel: 45, suceso: 'pasa1' }] }), { id: 'B', nombre: 'Ciclista', tipo: 'ciclista', color: OSCURO, u: -46, v: 20, vel: 20, orilla: 0.6 }, C({ sentido: -1, u: 118, v: 62, vel: 62 })],
        textos: { inicio: 'Una carretera con árboles a los dos lados y el sol muy bajo, de lado.', 'A:golpes': 'Sol, sombra, sol, sombra. Los ojos no se acostumbran a ninguna de las dos. A baja a 48.', 'A:ve': 'En una sombra había un ciclista de oscuro.', 'A:pasa1': 'Espera a que pase C, se separa y lo adelanta.', fin: 'Lo que está en la sombra se ve tarde. Afloja antes de entrar, no cuando ya has visto algo.' } },
      { n: 'Mal: a 85, que es una recta', ok: false, espera: 'choque', cola: 5,
        actores: [Ac({ u: -138, v: 85, vel: 85, alcance: 34, reac: 1.1, plan: [marca({ t: 1.3 }, 'golpes'), marca({ cerca: ['B', 32] }, 've')] }), { id: 'B', nombre: 'Ciclista', tipo: 'ciclista', color: OSCURO, u: -46, v: 20, vel: 20, orilla: 0.6 }, C({ sentido: -1, u: 118, v: 62, vel: 62 })],
        textos: { inicio: 'La misma recta, con el mismo sol entre los árboles.', 'A:golpes': 'Luz y sombra a golpes. Molesta, pero es una recta: A sigue a 85.', 'A:ve': 'Una de las sombras se movía.', choque: 'Era un ciclista.', fin: 'Que la carretera sea recta no quiere decir que veas lo que hay en ella.' } } ] },
  { id: 'SB-08', ...g, corto: 'El brillo del de delante', titulo: 'El sol rebota en el coche de delante y no ves que está frenando', dur: 24, ambiente: 'atardecer', solAz: 208, brillo: { de: 'B', dx: -1.75, z: 1.15, t0: 1.6, t1: 60 }, cruce: { ...AVENIDA, pasos: [NORTE] }, senales: [...S13(NORTE)], golpe: 'Alcance', cristal: { pelicula: 0.3 },
    norma: 'RGC arts. 45, 46.1.j y 54.1', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: levanta el pie', ok: true,
        actores: [A(62, { vel: v(38), bloquea: true, veA: [[0, 90], [1.6, 6]], ordenes: [{ en: -48, v: 24 }, { en: -22, v: 13 }, { en: 6, v: 34 }], avisos: [{ t: 1.7, suceso: 'brillo' }] }, { cEnt: 0 }), { id: 'B', nombre: 'B, va a girar', tipo: 'turismo', color: OSCURO, borrado: true, dLin: 40, hueco: 2, vel: { llega: 36, linea: 14, cruza: 14, giro: 14, sale: 24 }, ruta: { entra: OESTE, cEnt: 0, gira: 'izq' } }, C({ dLin: 74, vel: v(40), ruta: { entra: ESTE, cEnt: 0 } }), C({ id: 'D', nombre: 'D', color: BLANCO, dLin: 90, vel: v(40), ruta: { entra: ESTE, cEnt: 0 } })],
        textos: { inicio: 'El sol está bajo, a la espalda. A sigue a B.', 'A:brillo': 'El sol rebota en la luna trasera de B. No se le ven las luces de freno. A levanta el pie.', 'B:cedeCentro': 'B se ha parado en el centro para dejar pasar a C.', 'B:gira': 'A llega tan despacio que le da tiempo a esperar. B ya puede girar.', fin: 'El sol también deslumbra de rebote: en un coche, en un escaparate, en un charco. Más hueco hasta que se quite.' } },
      { n: 'Mal: sigue igual, con el reflejo', ok: false, espera: 'choque',
        actores: [A(74, { vel: v(47), bloquea: true, veA: [[0, 90], [1.6, 6]], avisos: [{ t: 1.7, suceso: 'brillo' }] }, { cEnt: 0 }), { id: 'B', nombre: 'B, va a girar', tipo: 'turismo', color: OSCURO, borrado: true, dLin: 40, hueco: 2, vel: { llega: 36, linea: 14, cruza: 14, giro: 14, sale: 24 }, ruta: { entra: OESTE, cEnt: 0, gira: 'izq' } }, C({ dLin: 74, vel: v(40), ruta: { entra: ESTE, cEnt: 0 } }), C({ id: 'D', nombre: 'D', color: BLANCO, dLin: 90, vel: v(40), ruta: { entra: ESTE, cEnt: 0 } })],
        textos: { inicio: 'La misma calle y el mismo sol. A sigue a B.', 'A:brillo': 'El reflejo le da en los ojos. A entorna los ojos y sigue igual.', choque: 'B estaba frenando para ceder el paso. A no le vio las luces.', fin: 'Si no le ves las luces de freno, no sabes si frena. Levanta el pie aunque «no pase nada».' } } ] },
  { id: 'SB-09', ...g, corto: 'Rasante hacia el sol', titulo: 'Un cambio de rasante hacia el sol, con un tractor al otro lado', dur: 26, ambiente: 'amanecer', ...sol(0, 5), via: { ...CONV, vista: 170, rasante: { u: -10, vision: 62 }, linea: [[-90, 'preaviso'], [60, 'continua'], [1e9, 'discontinua']] }, cristal: { pelicula: 0.35 },
    norma: 'RGC arts. 45, 46.1.h, 46.1.j, 87.1.a y 102.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: corona despacio', ok: true, cola: 5,
        actores: [Ac({ u: -165, v: 80, vel: 80, alcance: 40, plan: [{ cuando: { t: 1.6 }, haz: 'vel', v: 46, suceso: 'sube1' }, marca({ u: -26 }, 'arriba'), marca({ cerca: ['T', 40] }, 've')] }), { id: 'T', nombre: 'Tractor', tipo: 'tractor', color: VERDE, u: 16, v: 14, vel: 14 }, C({ sentido: -1, u: 130, v: 70, vel: 70 })],
        textos: { inicio: 'Amanece. La carretera sube, y arriba solo se ve cielo y sol.', 'A:sube1': 'Dos problemas a la vez: la cuesta tapa lo que hay detrás, y el sol tapa lo demás. A baja a 46.', 'A:arriba': 'Arriba, el sol le da de lleno.', 'A:ve': 'Un tractor, a cuarenta metros. A frena sin prisas.', fin: 'Un cambio de rasante hacia el sol es entrar a ciegas dos veces. Y nada de adelantar al tractor aquí.' } },
      { n: 'Mal: «por aquí no pasa nadie»', ok: false, espera: 'choque', cola: 5,
        actores: [Ac({ u: -165, v: 86, vel: 86, alcance: 40, reac: 1.2, plan: [marca({ t: 1.6 }, 'sube1'), marca({ u: -26 }, 'arriba')] }), { id: 'T', nombre: 'Tractor', tipo: 'tractor', color: VERDE, u: 16, v: 14, vel: 14 }, C({ sentido: -1, u: 130, v: 70, vel: 70 })],
        textos: { inicio: 'La misma cuesta, al amanecer. A la hace todos los días.', 'A:sube1': '«Por aquí nunca pasa nadie.» Sigue a 86.', 'A:arriba': 'Arriba, el sol le da de lleno.', choque: 'Hoy había un tractor.', fin: 'A 86 hacen falta más de cincuenta metros para parar, y solo se veían cuarenta. Conocer la carretera no te enseña lo que hay hoy en ella.' } } ] },
  { id: 'SB-10', ...g, corto: 'Adelantar con sol', titulo: 'Adelantar con el sol de cara', dur: 26, ambiente: 'atardecer', ...sol(0, 6), via: { ...CONV, vista: 170 }, cristal: { pelicula: 0.35, sucio: 0.12 }, golpe: 'Choque frontal',
    norma: 'RGC arts. 84.1, 87.1.a y 102.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: hoy no se adelanta', ok: true, cola: 4,
        actores: [Ac({ u: -150, v: 72, vel: 80, plan: [marca({ t: 1.4 }, 'duda'), { cuando: { t: 3.8 }, haz: 'vel', v: 60, suceso: 'queda' }, marca({ pasa: 'C' }, 'era')] }), { id: 'B', nombre: 'B, camión', tipo: 'camion', color: BLANCO, u: -112, v: 66, vel: 66 }, C({ nombre: 'C, sin luces', color: GRIS, faros: 'no', sentido: -1, u: 175, v: 84, vel: 84 })],
        textos: { inicio: 'La línea es discontinua y el camión va a 66. Pero el sol está justo de frente.', 'A:duda': 'A se asoma un poco. No ve a nadie… Tampoco ve la carretera.', 'A:queda': 'Se queda detrás y deja más hueco. El camión, además, le hace sombra.', 'A:era': 'Venía un coche gris, sin luces. No se había visto en ningún momento.', fin: 'Para adelantar hay que ver libre el otro carril. Si el sol no te deja comprobarlo, no se adelanta, aunque la línea lo permita.' } },
      { n: 'Mal: «no viene nadie»', ok: false, espera: 'choque', cola: 6,
        actores: [Ac({ u: -150, v: 72, vel: 80, alcance: 45, plan: [marca({ t: 1.4 }, 'duda'), { cuando: { t: 2.6 }, haz: 'adelanta', a: 'B', vel: 92, mira: { frente: false, vision: false }, desiste: false, avisa: 0.8 }] }), { id: 'B', nombre: 'B, camión', tipo: 'camion', color: BLANCO, u: -112, v: 66, vel: 66 }, C({ nombre: 'C, sin luces', color: GRIS, faros: 'no', sentido: -1, u: 175, v: 84, vel: 84, atento: false })],
        textos: { inicio: 'La misma carretera, el mismo camión y el mismo sol.', 'A:duda': 'Se asoma: solo ve luz. «No viene nadie.»', 'A:saleAdelantar': 'Y sale.', choque: 'C venía dentro del resplandor, a 84.', fin: 'A 90 y a 84, los dos coches se acercan casi 50 metros cada segundo. El sol no te da ese segundo.' } } ] },
];
