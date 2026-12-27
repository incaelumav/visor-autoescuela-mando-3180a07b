// escenas_remolques.js — grupo «Remolques, caravanas y sidecar» (R-01 a R-06). Motores: tramos.js (esc.via) y cruces.js (esc.cruce).
// Prototipo con textos propios. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Artículos leídos en el texto consolidado del Reglamento General de Circulación (BOE-A-2003-23514): 45, 48.1.a, 54, 76.1, 80.2, 81.1, 84.1, 84.3 y 85.3.
// Las velocidades, distancias y desvíos son ORIENTATIVOS: enseñan el efecto, no lo calculan.
// espera / muestra: suceso que tiene que darse en una versión «mal» (tramos / cruces). Lo comprueba prueba_remolques_escenas.mjs; el visor no los usa.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e;
const NORTE = 1, SUR = 3;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo_caravana', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });      // solo apunta un suceso, para el texto
const CONV = { clase: 'convencional', vmax: 90, vista: 150 };
const AUTOVIA = { clase: 'autovia', carriles: 2, vmax: 120, vista: 170 };
const FIS = 'Física (ilustrativo)';
const aparcado = (id, a, color) => ({ id, nombre: 'Coche aparcado', tipo: 'turismo', color, ruta: { fijo: { brazo: SUR, a, b: 6.35, sentido: 'llega' } } });
const VADO = { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: ['ceda', '', 'ceda', ''] };
const recula = pasos => ({ libre: { brazo: SUR, a: 58, carril: 0, sentido: 'llega', quedaParado: true, pasos: [{ m: 31, v: 25 }, { m: 4, giro: 16, v: 9, int: 'der' }, { m: 3.25, v: 8, int: 'der' }, ...pasos.map(p => ({ atras: true, v: 4, int: 'der', ...p }))] } });
const PEATON = { id: 'P', nombre: 'Peatón', tipo: 'peaton', color: NARANJA, ruta: { fijo: { brazo: SUR, a: 4.45, b: 6.15, sentido: 'sale' } } };

export const GRUPOS_REMOLQUES = [{ id: 'remolques', nombre: 'Remolques, caravanas y sidecar' }];
export const ESCENAS_REMOLQUES = [
  {
    id: 'R-01', grupo: 'remolques', corto: 'Caravana y viento', titulo: 'Caravana con viento de lado', via: { ...AUTOVIA, vista: 200, viento: { de: 'der', a: 2.4, zona: [-70, 600] } }, yo: 'A', dur: 14,
    norma: 'RGC arts. 45 y 48.1.a. El efecto del viento es física, no norma', fuente: FIS,
    variantes: [
      { n: 'Bien: afloja antes y con las dos manos', ok: true,
        actores: [A({ u: -180, vel: 85, manos: 0.2, firmeza: 2.6, plan: [{ cuando: { u: -145 }, haz: 'vel', v: 70, suceso: 'manga' }, marca({ u: -68 }, 'racha')] })],
        textos: { inicio: 'A lleva una caravana: es alta, ancha y pesa poco para su tamaño. El viento la mueve mucho.', 'A:manga': 'Antes de salir del resguardo, A baja a 70 y coge el volante con las dos manos.', 'A:racha': 'Entra la racha. A corrige suave, sin volantazos.', fin: 'El conjunto apenas se mueve. Con remolque, el máximo en autovía es 90, y con viento conviene ir bastante por debajo.' } },
      { n: 'Mal: deprisa y con una mano', ok: false, espera: 'A:seDesvia',
        actores: [A({ u: -190, vel: 105, exceso: true, manos: 1.3, firmeza: 0.85, plan: [marca({ u: -85 }, 'racha')] })],
        textos: { inicio: 'A va a 105, relajado y con una mano. Con remolque el máximo en autovía es 90.', 'A:racha': 'La racha coge de lleno el costado de la caravana.', 'A:seDesvia': 'El conjunto se va hacia el carril de al lado antes de que A reaccione.', fin: 'A más velocidad, más se va y menos tiempo hay. Si empieza a balancearse: suelta el gas y sujeta firme, sin volantazos.' } },
    ],
  },
  {
    id: 'R-02', grupo: 'remolques', corto: 'Marcha atrás con remolque', titulo: 'Meter el remolque marcha atrás en un garaje', yo: 'A', cruce: VADO,
    marcas: [{ tipo: 'garaje', brazo: SUR, a: 30, boca: 3.6, fondo: 3.4, largo: 8 }],
    norma: 'RGC arts. 80.2 y 81.1. La técnica es un consejo', fuente: 'Norma y consejo',
    variantes: [
      { n: 'Bien: primero al lado contrario', ok: true,
        actores: [A({ tipo: 'turismo_remolque', v0: 25, ruta: recula([{ m: 1.75, giro: -19, mira: true, suceso: 'contra' }, { m: 2.75, giro: 30, suceso: 'sigue' }, { m: 5, giro: 23 }, { m: 5.25, giro: 38, suceso: 'recto' }]) }), aparcado('K1', 22.5, VERDE), aparcado('K2', 38.5, GRIS)],
        textos: { inicio: 'A quiere meter el remolque en el garaje de la derecha. Lo rebasa y se para.', 'A:contra': 'Marcha atrás, muy despacio: la trasera del coche va primero al lado contrario. Así el remolque apunta al garaje.', 'A:sigue': 'Cuando el remolque ya gira, el coche cambia de lado y lo sigue.', 'A:recto': 'Remolque y coche se ponen en línea.', fin: 'El remolque va al revés que la trasera del coche. Despacio, como mucho 15 metros, y si no se ve bien, con alguien fuera que avise.' } },
      { n: 'Mal: gira como si no lo llevara', ok: false, muestra: 'A:tijera',
        actores: [A({ tipo: 'turismo_remolque', v0: 25, ruta: recula([{ m: 1.25, mira: true, suceso: 'gira' }, { m: 2.25, giro: 20, v: 3 }, { m: 0.25, giro: 2, v: 2, suceso: 'tijera' }]) }), aparcado('K1', 22.5, VERDE), aparcado('K2', 38.5, GRIS)],
        textos: { inicio: 'A rebasa el garaje de la derecha para entrar marcha atrás con el remolque.', 'A:gira': 'Gira el volante hacia el garaje, como haría con el coche solo.', 'A:tijera': 'El remolque se va al otro lado y se cierra contra el coche: hace la tijera.', fin: 'Cerrado así ya no se arregla marcha atrás. Hay que parar, ir hacia delante hasta estirar el conjunto y empezar de nuevo.' } },
    ],
  },
  {
    id: 'R-03', grupo: 'remolques', corto: 'Adelantar con caravana', titulo: 'Adelantar contando con el largo de la caravana', via: { ...CONV, vista: 260 }, yo: 'A', dur: 24,
    norma: 'RGC arts. 48.1.a, 84.1, 84.3 y 85.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera y vuelve con hueco', ok: true,
        actores: [A({ u: -190, v: 50, vel: 80, plan: [{ haz: 'adelanta', a: 'B', vel: 80 }] }), B({ nombre: 'Tractor', tipo: 'tractor', u: -140, vel: 30 }), C({ sentido: -1, u: 40, vel: 80 })],
        textos: { inicio: 'A alcanza a un tractor. Con la caravana el conjunto mide casi 11 metros y tarda más en pasar.', 'A:esperaFrente': 'Viene C de frente: A espera detrás, con distancia.', 'A:saleAdelantar': 'Ahora no viene nadie en mucho trecho. A avisa y sale.', 'A:adelantado': 'Vuelve cuando la caravana entera ha dejado atrás al tractor.', fin: 'Al volver cuenta la cola de la caravana, no la del coche. Con remolque, el máximo en esta carretera es 80.' } },
      { n: 'Mal: vuelve como si fuera solo', ok: false, espera: 'choque',
        actores: [A({ u: -190, v: 55, vel: 60, plan: [{ haz: 'adelanta', a: 'B', vel: 58, vuelve: -12, durVuelta: 1.6 }] }), B({ nombre: 'Tractor', tipo: 'tractor', u: -140, vel: 30, facilita: false, atento: false })],
        textos: { inicio: 'La misma carretera, sin nadie de frente. A va a adelantar al tractor.', 'A:saleAdelantar': 'Sale bien, con sitio de sobra.', 'A:vuelve': 'El coche ya ha pasado y A vuelve a su carril. Se le ha olvidado la caravana.', choque: 'La caravana todavía iba al lado del tractor y lo golpea.', fin: 'Antes de volver, mira por el espejo que se vea entero al adelantado detrás de la caravana.' } },
    ],
  },
  {
    id: 'R-04', grupo: 'remolques', corto: 'Giro cerrado', titulo: 'Giro cerrado: la caravana recorta la esquina', yo: 'A', cruce: { forma: 'cruz', carriles: 1, rc: 4, senal: ['ceda', '', 'ceda', ''] },
    norma: 'RGC art. 76.1. Que el remolque recorta es física', fuente: 'Norma y física (ilustrativo)',
    variantes: [
      { n: 'Bien: se abre un poco y gira más tarde', ok: true,
        actores: [A({ v0: 25, dLin: 34, vel: { llega: 25, linea: 14, giro: 11, sale: 20 }, ruta: { entra: SUR, gira: 'der', lat: [[16, 0], [5, -0.6], [-2, -0.6], [-14, 0]] } }), PEATON],
        textos: { inicio: 'A gira a la derecha en una calle estrecha. Las ruedas de la caravana pasan más cerca de la esquina que las del coche.', 'A:entra': 'Entra despacio, algo abierto y sin salirse de su carril, mirando el espejo derecho.', fin: 'La caravana pasa sin tocar el bordillo. Si no cabe, se extreman las precauciones: parar, mirar y dejar pasar.' } },
      { n: 'Mal: gira pegado al bordillo', ok: false, espera: 'choque', muestra: 'choque',
        actores: [A({ v0: 25, dLin: 34, vel: { llega: 25, linea: 14, giro: 11, sale: 20 }, atento: false, ruta: { entra: SUR, gira: 'der', lat: [[14, 0], [4, 1.15], [-2, 1.15], [-12, 0]] } }), PEATON],
        textos: { inicio: 'A gira a la derecha pegado a la esquina, como si llevara solo el coche.', choque: 'El coche pasa, pero la caravana recorta, se sube a la acera y da a quien esperaba.', fin: 'Cuanto más lejos va el eje del remolque, más recorta. En cada giro, un ojo al espejo del lado de dentro.' } },
    ],
  },
  {
    id: 'R-05', grupo: 'remolques', corto: 'Frenar con remolque cargado', titulo: 'Con el remolque cargado se tarda más en parar', via: { ...CONV }, yo: 'A', dur: 13,
    norma: 'RGC arts. 45 y 54.1', fuente: 'Norma y física (ilustrativo)',
    variantes: [
      { n: 'Bien: más distancia que de costumbre', ok: true,
        actores: [A({ tipo: 'turismo_motos', u: -160, vel: 70, distancia: 3.5 }), B({ u: -76, vel: 70, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 4, suceso: 'frena' }] })],
        textos: { inicio: 'A lleva dos motos en el remolque. Va a 70 y deja más de 3 segundos con B.', 'B:frena': 'B frena fuerte.', 'A:alcanza': 'A tiene sitio de sobra: frena suave y el remolque no empuja.', fin: 'El remolque pesa y empuja: hacen falta más metros. La distancia se deja antes, no cuando ya se frena.' } },
      { n: 'Mal: la distancia de siempre', ok: false, espera: 'choque',
        actores: [A({ tipo: 'turismo_motos', u: -110, vel: 70, atento: false, plan: [{ cuando: { tras: 'B:frena', mas: 0.9 }, haz: 'frena', dec: 3.2, hasta: 0, suceso: 'tarde' }] }), B({ u: -76, vel: 70, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 5.5, suceso: 'frena' }] })],
        textos: { inicio: 'A lleva dos motos en el remolque y va detrás de B, a poco más de un segundo.', 'B:frena': 'B frena fuerte.', 'A:tarde': 'A pisa el freno enseguida, pero el remolque cargado empuja y el conjunto apenas se frena.', choque: 'No le llegan los metros.', fin: 'Con el coche solo quizá habría parado. Con carga hay que ir más despacio y dejar más distancia.' } },
    ],
  },
  {
    id: 'R-06', grupo: 'remolques', corto: 'Sidecar en curva', titulo: 'Moto con sidecar en una curva a la derecha', via: { ...CONV, vista: 130, linea: [[Infinity, 'continua']], curva: { u0: -40, u1: 80, radio: 70, lado: 'der' } }, yo: 'A', dur: 19,
    norma: 'RGC art. 45. El comportamiento del sidecar es física', fuente: FIS,
    variantes: [
      { n: 'Bien: afloja en la recta', ok: true,
        actores: [A({ tipo: 'moto_sidecar', u: -125, v: 75, vel: 75, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 45, suceso: 'afloja' }, { cuando: { u: 55 }, haz: 'vel', v: 70, suceso: 'sigue' }] })],
        textos: { inicio: 'Una moto con sidecar no se inclina en las curvas como una moto sola.', 'A:afloja': 'A reduce antes de llegar, todavía en la recta.', 'A:sigue': 'Sale de la curva y vuelve a acelerar.', fin: 'Con el sidecar a la derecha, en las curvas a la derecha su rueda tiende a levantarse. Se entra despacio.' } },
      { n: 'Mal: entra como con la moto sola', ok: false, espera: 'A:saleVia',
        actores: [A({ tipo: 'moto_sidecar', u: -125, v: 85, vel: 85, atento: false, saleVia: { u: 8, lado: 'izq' }, plan: [marca({ u: -45 }, 'curva')] })],
        textos: { inicio: 'A llega a la misma curva a 85, como si llevara la moto sola.', 'A:curva': 'La moto no puede inclinarse. El peso se va hacia fuera y la rueda del sidecar pierde apoyo.', 'A:saleVia': 'No consigue cerrar la curva: cruza el carril contrario y se sale por la izquierda.', fin: 'Dentro de la curva ya es tarde. La velocidad se baja antes, y con un sidecar, bastante más.' } },
    ],
  },
];
