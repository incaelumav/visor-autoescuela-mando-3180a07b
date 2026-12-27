// escenas_choques.js — «Los choques más habituales»: una escena por cada tipo de siniestro de la tabla de la DGT que los motores saben
// representar. El número de la escena es el del tipo en esa tabla (Anuario Estadístico de Accidentes 2023, tabla 28, pág. 132; copiada en
// Autoescuela\DATOS_choques.md): CH-01 frontolateral, CH-02 alcance, CH-04 atropello, CH-05 lateral, CH-08 frontal y CH-10 múltiple.
// Faltan a propósito, porque el motor no los representa y no se fingen: 3 salida de la vía, 6 caída, 7 vuelco y 9 obstáculo.
// Cada escena: primero «Cómo se evita» (ok: true) y después «El choque» (ok: false). espera: 'choque' en todas las segundas.
// golpe: cómo tiene que llamar choque.js a ese golpe (lo comprueba prueba_choques.mjs). dgt: los datos de la tabla, tal cual.
// Formato de «cruce» y de «via» y de los actores: cabeceras de cruces.js y tramos.js. Textos propios, sin detalle escabroso.
// Las velocidades y las distancias están acortadas para que quepan en la imagen.
// ES UN PROTOTIPO PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const SUR = 3, ESTE = 0;
const FUENTE = 'Norma. Datos: DGT, Anuario Estadístico de Accidentes 2023, tabla 28';

export const GRUPOS_CHOQUES = [{ id: 'choques', nombre: 'Los choques más habituales' }];

export const ESCENAS_CHOQUES = [
  {
    id: 'CH-01', grupo: 'choques', corto: 'Choque frontolateral', titulo: 'Choque frontolateral: el más frecuente, sobre todo en ciudad', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: ['', 'ceda', '', 'ceda'] }, golpe: 'Choque frontolateral',
    dgt: { n: 1, tipo: 'Colisión frontolateral', accidentes: 21756, fallecidos: 196, ano: 2023 },
    norma: 'RGC art. 56.5', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ ruta: { entra: SUR }, dLin: 70 }), B({ ruta: { entra: ESTE }, dLin: 66 })],
        textos: { inicio: 'El choque frontolateral es el más frecuente: 21.756 accidentes con víctimas en España en 2023 (DGT), 17.365 de ellos en ciudad. Aquí, un cruce en el que A tiene que ceder.', 'A:cede': 'A ve el ceda el paso, levanta el pie y mira a los dos lados.', 'B:entra': 'B tiene preferencia y pasa.', 'A:entra': 'Con el cruce libre, pasa A.', fin: 'Se llega despacio, mirando a los dos lados y dispuesto a parar.' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ ruta: { entra: SUR }, dLin: 70, cede: false, modera: false, atento: false }), B({ ruta: { entra: ESTE }, dLin: 70, atento: false })],
        textos: { inicio: 'El mismo cruce. A llega sin aflojar y no ha visto el ceda el paso.', 'A:seCuela': 'A entra. B, que tiene preferencia, ya no puede hacer nada.', choque: 'Uno da de frente y el otro lo recibe de lado, donde hay mucha menos chapa que proteja.', fin: 'En 2023 hubo 21.756 accidentes de este tipo, con 196 fallecidos (DGT).' } },
    ],
  },
  {
    id: 'CH-02', grupo: 'choques', corto: 'Alcance por detrás', titulo: 'Alcance: el de delante frena y el de detrás no llega a parar', yo: 'A',
    via: { clase: 'convencional', vmax: 90, vista: 130 }, golpe: 'Alcance por detrás',
    dgt: { n: 2, tipo: 'Colisión por alcance', accidentes: 17098, fallecidos: 129, ano: 2023 },
    norma: 'RGC art. 54.1', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ u: -125, v: 70, vel: 70, distancia: 2.6 }), B({ u: -65, v: 70, vel: 70, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 4, seg: 3, suceso: 'frena' }] })],
        textos: { inicio: 'El alcance es el segundo más frecuente: 17.098 accidentes con víctimas en 2023 (DGT). A va detrás de B y deja sitio de sobra.', 'B:frena': 'B frena hasta pararse.', 'A:alcanza': 'A lo ve enseguida y frena con calma.', fin: 'Con distancia y atención, un frenazo del de delante se queda en nada.' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ u: -100, v: 70, vel: 70, atento: false }), B({ u: -65, v: 70, vel: 70, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 4, suceso: 'frena' }] })],
        textos: { inicio: 'La misma carretera. A va más cerca de B y se distrae un momento.', 'B:frena': 'B frena. A no está mirando.', choque: 'Cuando A levanta la vista ya no queda sitio.', fin: 'En 2023 hubo 17.098 alcances con víctimas y 129 fallecidos (DGT): 9.327 en ciudad y 7.771 en carretera.' } },
    ],
  },
  {
    id: 'CH-04', grupo: 'choques', corto: 'Atropello', titulo: 'Atropello: a quien va a pie no lo protege nada', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, pasos: true, senal: ['ceda', '', 'ceda', ''] }, golpe: 'Atropello',
    dgt: { n: 4, tipo: 'Atropello a personas', accidentes: 12541, fallecidos: 334, ano: 2023 },
    norma: 'RGC arts. 65.1.a y 46.1.b', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ ruta: { entra: SUR }, dLin: 62 }), { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, ruta: { cruza: SUR, lado: 'der' }, dLin: 7.5 }],
        textos: { inicio: 'En 2023 hubo 12.541 atropellos a personas con víctimas (DGT), 11.846 de ellos en ciudad. Aquí, un paso de peatones sin semáforo.', 'A:cedePeaton': 'A ve a la persona acercarse y levanta el pie con tiempo.', 'P:entra': 'La persona cruza tranquila.', 'A:entra': 'Cuando ha pasado, A sigue.', fin: 'Al paso se llega mirando las aceras y a una velocidad que permita parar.' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ ruta: { entra: SUR }, dLin: 62, cedePie: 'nunca', atento: false }), { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, ruta: { cruza: SUR, lado: 'der' }, dLin: 5, mira: false, atento: false }],
        textos: { inicio: 'El mismo paso. A va pendiente de otra cosa y no afloja.', 'P:entra': 'La persona empieza a cruzar: tiene prioridad.', choque: 'A no ha frenado.', fin: 'En 2023 hubo 12.541 atropellos con víctimas y 334 fallecidos (DGT). La velocidad del coche lo cambia todo: mira la ficha del golpe.' } },
    ],
  },
  {
    id: 'CH-05', grupo: 'choques', corto: 'Choque lateral', titulo: 'Choque lateral: cambiar de carril sin mirar al lado', yo: 'A',
    via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 170 }, golpe: 'Golpe lateral',
    dgt: { n: 5, tipo: 'Colisión lateral', accidentes: 8976, fallecidos: 52, ano: 2023 },
    norma: 'RGC art. 74.2', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ u: -130, carril: 1, v: 90, vel: 90, plan: [{ cuando: { t: 1.5 }, haz: 'carril', a: 2, suceso: 'cambia' }] }), B({ u: -134, carril: 2, v: 105, vel: 105 })],
        textos: { inicio: 'En 2023 hubo 8.976 choques laterales con víctimas (DGT), 6.227 de ellos en ciudad. A quiere pasar al carril izquierdo; B va por él, casi a su lado.', 'A:cedeCarril': 'A mira el espejo y gira la cabeza: ahí está B. Espera.', 'A:cambia': 'B ya ha pasado. Ahora A cambia de carril.', fin: 'Espejo, ángulo muerto e intermitente, en ese orden y antes de moverse.' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ u: -130, carril: 1, v: 100, vel: 100, plan: [{ cuando: { t: 2.4 }, haz: 'carril', a: 2, cede: false, avisa: 0.3, dur: 2.2, suceso: 'cambia' }] }), B({ u: -131, carril: 2, v: 100, vel: 100, atento: false })],
        textos: { inicio: 'La misma autovía. B va al lado de A, justo en el ángulo muerto.', 'A:cambia': 'A mira solo un instante el espejo, no ve a nadie y se mueve.', choque: 'Se dan de costado. Van casi a la misma velocidad y el golpe es pequeño, pero los dos siguen lanzados. Lo que pase después no se simula.', fin: 'En 2023 hubo 8.976 choques laterales, con 52 fallecidos (DGT).' } },
    ],
  },
  {
    id: 'CH-08', grupo: 'choques', corto: 'Choque frontal', titulo: 'Choque frontal: de los menos frecuentes y de los que más matan', yo: 'A',
    via: { clase: 'convencional', vmax: 90, vista: 170 }, golpe: 'Choque frontal',
    dgt: { n: 8, tipo: 'Colisión frontal', accidentes: 3281, fallecidos: 263, ano: 2023 },
    norma: 'RGC art. 84.1', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ u: -150, v: 50, vel: 90, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'B' }] }), B({ tipo: 'furgo', u: -125, vel: 50 }), C({ sentido: -1, u: -50, vel: 90 })],
        textos: { inicio: 'El choque frontal no es de los más frecuentes, 3.281 accidentes con víctimas en 2023 (DGT), pero dejó 263 fallecidos. A quiere adelantar y viene C.', 'A:esperaFrente': 'A no sale: C viene de frente.', 'A:saleAdelantar': 'C ya ha pasado y no viene nadie más. Ahora sí.', 'A:adelantado': 'A vuelve a su carril con sitio de sobra.', fin: 'Si viene alguien, se espera. Unos segundos detrás de una furgoneta no cuestan nada.' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ u: -160, v: 50, vel: 90, atento: false, plan: [{ haz: 'adelanta', a: 'B', mira: false, desiste: false, avisa: 0.6 }] }), B({ tipo: 'furgo', u: -135, vel: 50 }), C({ sentido: -1, u: 57, vel: 90, atento: false })],
        textos: { inicio: 'La misma carretera. A tiene prisa y no comprueba si viene alguien.', 'A:saleAdelantar': 'A sale al carril contrario. C viene de frente.', choque: 'De frente, las dos velocidades se suman.', fin: 'En 2023, 263 fallecidos en 3.281 choques frontales (DGT); 245 de ellos, en carretera.' } },
    ],
  },
  {
    id: 'CH-10', grupo: 'choques', corto: 'Choque en cadena', titulo: 'Choque múltiple: uno frena y detrás no para nadie', yo: 'A',
    via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 170 }, golpe: 'Alcance por detrás', golpes: 2,
    dgt: { n: 10, tipo: 'Colisión múltiple o en caravana', accidentes: 2107, fallecidos: 20, ano: 2023 },
    norma: 'RGC art. 54.1', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [B({ u: -40, carril: 1, v: 80, vel: 80, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 3.5, seg: 3, suceso: 'frena' }] }), A({ u: -110, carril: 1, v: 80, vel: 80, distancia: 2.6 }), C({ u: -180, carril: 1, v: 80, vel: 80, distancia: 2.6 })],
        textos: { inicio: 'En 2023 hubo 2.107 choques múltiples o en caravana con víctimas (DGT), 1.302 de ellos en carretera. Aquí van tres coches seguidos y todos dejan distancia.', 'B:frena': 'B se encuentra una retención y frena.', 'A:alcanza': 'A frena poco a poco: así también avisa a C.', 'C:alcanza': 'C hace lo mismo.', fin: 'La distancia de cada uno protege también a los de detrás.' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [B({ u: -40, carril: 1, v: 80, vel: 80, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 5, suceso: 'frena' }] }), A({ u: -62, carril: 1, v: 80, vel: 80, atento: false }), C({ u: -88, carril: 1, v: 80, vel: 80, atento: false })],
        textos: { inicio: 'Los mismos tres coches, ahora muy pegados.', 'B:frena': 'B frena de golpe.', choque: 'A no puede parar y da a B. C, que va igual de cerca, da después a A.', fin: 'En 2023 hubo 2.107 choques de este tipo, con 20 fallecidos (DGT). La ficha del golpe explica solo el primero.' } },
    ],
  },
];
