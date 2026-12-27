// escenas_choques.js — «Los choques más habituales»: una escena por cada tipo de siniestro de la tabla de la DGT que los motores saben
// representar. El número de la escena es el del tipo en esa tabla (Anuario Estadístico de Accidentes 2023, tabla 28, pág. 132; copiada en
// Autoescuela\DATOS_choques.md): CH-01 frontolateral, CH-02 alcance, CH-03 salida de la vía, CH-04 atropello, CH-05 lateral, CH-06 caída, CH-07 vuelco,
// CH-08 frontal, CH-09 obstáculo y CH-10 múltiple. Están las diez.
// tras: true → lo que pasa después del golpe lo mueve tras_golpe.js (los vehículos se empujan, giran y patinan hasta pararse; la moto y el motorista
// resbalan; el coche vuelca o no según cómo entre en la cuneta). En la 6 y la 7, «pierde» dice en el actor cómo pierde el control.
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
    cruce: { forma: 'cruz', carriles: 1, senal: ['', 'ceda', '', 'ceda'] }, tras: true, golpe: 'Choque frontolateral',
    dgt: { n: 1, tipo: 'Colisión frontolateral', accidentes: 21756, fallecidos: 196, ano: 2023 },
    norma: 'RGC art. 56.5', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ ruta: { entra: SUR }, dLin: 70 }), B({ ruta: { entra: ESTE }, dLin: 66 })],
        textos: { inicio: 'Un cruce en el que A tiene que ceder. B viene por la otra calle.', 'A:cede': 'A ve el ceda el paso, levanta el pie y mira a los dos lados.', 'B:entra': 'B tiene preferencia y pasa.', 'A:entra': 'Con el cruce libre, pasa A.', fin: 'Se llega despacio, mirando a los dos lados y dispuesto a parar. Es el choque más frecuente: 21.756 con víctimas en 2023 (DGT).' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ ruta: { entra: SUR }, dLin: 70, cede: false, modera: false, atento: false }), B({ ruta: { entra: ESTE }, dLin: 70, atento: false })],
        textos: { inicio: 'El mismo cruce. A llega sin aflojar y no ha visto el ceda el paso.', 'A:seCuela': 'A entra. B, que tiene preferencia, ya no puede hacer nada.', choque: 'Uno da de frente y el otro lo recibe de lado, donde hay mucha menos chapa que proteja.', fin: 'En 2023 hubo 21.756 accidentes de este tipo, con 196 fallecidos (DGT).' } },
    ],
  },
  {
    id: 'CH-02', grupo: 'choques', corto: 'Alcance por detrás', titulo: 'Alcance: el de delante frena y el de detrás no llega a parar', yo: 'A',
    via: { clase: 'convencional', vmax: 90, vista: 130 }, tras: true, golpe: 'Alcance por detrás',
    dgt: { n: 2, tipo: 'Colisión por alcance', accidentes: 17098, fallecidos: 129, ano: 2023 },
    norma: 'RGC art. 54.1', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ u: -125, v: 70, vel: 70, distancia: 2.6 }), B({ u: -65, v: 70, vel: 70, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 4, seg: 3, suceso: 'frena' }] })],
        textos: { inicio: 'A va detrás de B y deja sitio de sobra.', 'B:frena': 'B frena hasta pararse.', 'A:alcanza': 'A lo ve enseguida y frena con calma.', fin: 'Con distancia y atención, un frenazo se queda en nada. Es el segundo choque más frecuente: 17.098 con víctimas en 2023 (DGT).' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ u: -100, v: 70, vel: 70, atento: false }), B({ u: -65, v: 70, vel: 70, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 4, suceso: 'frena' }] })],
        textos: { inicio: 'La misma carretera. A va más cerca de B y se distrae un momento.', 'B:frena': 'B frena. A no está mirando.', choque: 'Cuando A levanta la vista ya no queda sitio.', fin: 'En 2023 hubo 17.098 alcances con víctimas y 129 fallecidos (DGT): 9.327 en ciudad y 7.771 en carretera.' } },
    ],
  },
  {
    id: 'CH-03', grupo: 'choques', corto: 'Salida de la vía', titulo: 'Salida de la vía: demasiado rápido para la curva', yo: 'A',
    via: { clase: 'convencional', vmax: 90, vista: 130, curva: { u0: -40, u1: 90, radio: 75, lado: 'izq' }, obstaculos: [{ tipo: 'arbol', u: 34, lado: 1, fuera: 1.6, id: 'arbol' }] }, tras: true, golpe: 'Choque contra un árbol',
    dgt: { n: 3, tipo: 'Salida de la vía (todas)', accidentes: 15665, fallecidos: 642, ano: 2023 },
    norma: 'RGC art. 45', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ u: -125, v: 80, vel: 80, plan: [{ cuando: { t: 0.8 }, haz: 'vel', v: 50, suceso: 'afloja' }, { cuando: { u: 95 }, haz: 'vel', v: 80, suceso: 'sigue' }] })],
        textos: { inicio: 'Una curva a la izquierda en carretera. No interviene ningún otro vehículo.', 'A:afloja': 'A ve la curva y baja la velocidad antes de llegar, en la recta.', 'A:sigue': 'La curva queda atrás: ahora sí, acelera.', fin: 'A la curva se llega ya despacio: dentro, los neumáticos bastante tienen con girar. En 2023 hubo 15.665 salidas de la vía con víctimas (DGT).' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ u: -125, v: 90, vel: 90, atento: false, saleVia: true })],
        textos: { inicio: 'La misma curva, seca y sin nadie más. A llega a 90 km/h y no afloja.', 'A:saleVia': 'Los neumáticos no dan para tanto: el coche sigue casi recto y se sale por fuera de la curva.', choque: 'Fuera del asfalto hay un árbol. No se mueve: toda la energía se la queda el coche.', fin: 'En 2023 hubo 15.665 salidas de la vía y 642 fallecidos (DGT): el tipo de accidente que más muertes dejó.' } },
    ],
  },
  {
    id: 'CH-04', grupo: 'choques', corto: 'Atropello', titulo: 'Atropello: a quien va a pie no lo protege nada', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, pasos: true, senal: ['ceda', '', 'ceda', ''] }, tras: true, golpe: 'Atropello',
    dgt: { n: 4, tipo: 'Atropello a personas', accidentes: 12541, fallecidos: 334, ano: 2023 },
    norma: 'RGC arts. 65.1.a y 46.1.b', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ ruta: { entra: SUR }, dLin: 62 }), { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, ruta: { cruza: SUR, lado: 'der' }, dLin: 7.5 }],
        textos: { inicio: 'Un paso de peatones sin semáforo. Una persona se acerca para cruzar.', 'A:cedePeaton': 'A ve a la persona acercarse y levanta el pie con tiempo.', 'P:entra': 'La persona cruza tranquila.', 'A:entra': 'Cuando ha pasado, A sigue.', fin: 'Al paso se llega mirando las aceras y pudiendo parar. En 2023 hubo 12.541 atropellos con víctimas (DGT), 11.846 en ciudad.' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ ruta: { entra: SUR }, dLin: 62, cedePie: 'nunca', atento: false }), { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, ruta: { cruza: SUR, lado: 'der' }, dLin: 5, mira: false, atento: false }],
        textos: { inicio: 'El mismo paso. A va pendiente de otra cosa y no afloja.', 'P:entra': 'La persona empieza a cruzar: tiene prioridad.', choque: 'A no ha frenado.', fin: 'En 2023 hubo 12.541 atropellos con víctimas y 334 fallecidos (DGT). La velocidad del coche lo cambia todo: mira la ficha del golpe.' } },
    ],
  },
  {
    id: 'CH-05', grupo: 'choques', corto: 'Choque lateral', titulo: 'Choque lateral: cambiar de carril sin mirar al lado', yo: 'A',
    via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 170 }, tras: true, golpe: 'Golpe lateral',
    dgt: { n: 5, tipo: 'Colisión lateral', accidentes: 8976, fallecidos: 52, ano: 2023 },
    norma: 'RGC art. 74.2', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ u: -130, carril: 1, v: 90, vel: 90, plan: [{ cuando: { t: 1.5 }, haz: 'carril', a: 2, suceso: 'cambia' }] }), B({ u: -134, carril: 2, v: 105, vel: 105 })],
        textos: { inicio: 'En una autovía, A quiere pasar al carril izquierdo. B va por él, casi a su lado.', 'A:cedeCarril': 'A mira el espejo y gira la cabeza: ahí está B. Espera.', 'A:cambia': 'B ya ha pasado. Ahora A cambia de carril.', fin: 'Espejo, ángulo muerto e intermitente, en ese orden y antes de moverse. En 2023 hubo 8.976 choques laterales con víctimas (DGT), 6.227 en ciudad.' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ u: -130, carril: 1, v: 100, vel: 100, plan: [{ cuando: { t: 2.4 }, haz: 'carril', a: 2, cede: false, avisa: 0.3, dur: 2.2, suceso: 'cambia' }] }), B({ u: -131, carril: 2, v: 100, vel: 100, atento: false })],
        textos: { inicio: 'La misma autovía. B va al lado de A, justo en el ángulo muerto.', 'A:cambia': 'A mira solo un instante el espejo, no ve a nadie y se mueve.', choque: 'Se dan de costado. El golpe es pequeño y los dos conservan el control: frenan en su carril. A esa velocidad no siempre sale tan bien.', fin: 'En 2023 hubo 8.976 choques laterales, con 52 fallecidos (DGT).' } },
    ],
  },
  {
    id: 'CH-06', grupo: 'choques', corto: 'Caída de la moto', titulo: 'Caída: una curva mojada y demasiada velocidad para dos ruedas', yo: 'A',
    via: { clase: 'convencional', vmax: 90, vista: 120, firme: 'mojado', curva: { u0: -20, u1: 60, radio: 50, lado: 'der' }, obstaculos: [{ tipo: 'arbol', u: 20, lado: -1, fuera: 14, id: 'arbol' }] }, ambiente: 'lluvia', tras: true, golpe: 'Caída de la moto',
    // (el árbol está lejos de por donde se resbala: con algo plantado por fuera, suelo_tramo.js no pone quitamiedos, que aquí habría que atravesar)
    dgt: { n: 6, tipo: 'Caída', accidentes: 8458, fallecidos: 49, ano: 2023 },
    norma: 'RGC arts. 45, 46.1.g y 118.1', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ tipo: 'moto', u: -100, v: 60, vel: 60, plan: [{ cuando: { t: 0.8 }, haz: 'vel', v: 38, suceso: 'afloja' }, { cuando: { u: 66 }, haz: 'vel', v: 60, suceso: 'sigue' }] })],
        textos: { inicio: 'Llueve. A va en moto y llega a una curva a la derecha.', 'A:afloja': 'A baja la velocidad en la recta, con la moto derecha y sin brusquedades.', 'A:sigue': 'Ha pasado la curva sin inclinar apenas. Ahora acelera, poco a poco.', fin: 'En mojado, menos velocidad y menos inclinación. Y siempre casco abrochado y calzado cerrado. En 2023 hubo 8.458 caídas con víctimas (DGT), 7.037 en ciudad.' } },
      { n: 'La caída', ok: false, espera: 'choque',
        actores: [A({ tipo: 'moto', u: -100, v: 60, vel: 60, atento: false, saleVia: true, pierde: 'caida' })],
        textos: { inicio: 'La misma curva mojada. A no afloja: entra a 60 km/h.', 'A:saleVia': 'La curva pide más agarre del que dan los neumáticos en mojado. La moto se va de lado.', choque: 'La moto y el motorista resbalan cada uno por su cuenta. Aquí es donde trabajan el casco, los guantes y la ropa.', fin: 'En 2023 hubo 8.458 caídas con víctimas y 49 fallecidos (DGT). Lo que protege al caer es lo que se llevaba puesto al salir.' } },
    ],
  },
  {
    id: 'CH-07', grupo: 'choques', corto: 'Vuelco', titulo: 'Vuelco: salirse y dar un volantazo para volver', yo: 'A',
    via: { clase: 'convencional', vmax: 90, vista: 130, curva: { u0: -30, u1: 40, radio: 36, lado: 'izq' }, obstaculos: [{ tipo: 'arbol', u: 6, lado: 1, fuera: 16, id: 'arbol' }] }, tras: true, golpe: 'Vuelco',
    dgt: { n: 7, tipo: 'Vuelco', accidentes: 3676, fallecidos: 20, ano: 2023 },
    norma: 'RGC arts. 45 y 117.1', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ u: -115, v: 63, vel: 63, plan: [{ cuando: { t: 0.8 }, haz: 'vel', v: 40, suceso: 'afloja' }, { cuando: { u: 46 }, haz: 'vel', v: 63, suceso: 'sigue' }] })],
        textos: { inicio: 'Una curva cerrada a la izquierda. Por fuera hay una cuneta.', 'A:afloja': 'A baja la velocidad en la recta, antes de girar.', 'A:sigue': 'La curva queda atrás.', fin: 'Casi todos los vuelcos empiezan saliéndose. Si se llega despacio, no hay nada que corregir. En 2023 hubo 3.676 vuelcos con víctimas (DGT), 2.560 en ciudad.' } },
      { n: 'El vuelco', ok: false, espera: 'choque',
        actores: [A({ u: -115, v: 63, vel: 63, atento: false, saleVia: true, pierde: 'vuelco' })],
        textos: { inicio: 'La misma curva. A llega a 63 km/h y no afloja.', 'A:saleVia': 'El coche se va hacia fuera. A da un volantazo para volver y se queda cruzado.', choque: 'De lado, las ruedas se clavan en la tierra de la cuneta y el coche vuelca. Mira en la ficha, con «Ver dentro», lo que hace el cinturón.', fin: 'En 2023 hubo 3.676 vuelcos con víctimas y 20 fallecidos (DGT). En llano y sobre el asfalto, un turismo así habría patinado sin volcar.' } },
      { n: 'Se sale, pero no vuelca', ok: false, espera: 'saleVia',
        actores: [A({ u: -115, v: 63, vel: 63, atento: false, saleVia: true, pierde: 'recto' })],
        textos: { inicio: 'La misma curva, a los mismos 63 km/h.', 'A:saleVia': 'Se sale igual, pero no da un volantazo ni frena de golpe: sujeta el volante recto.', fin: 'El coche baja la cuneta de frente y se para en el campo, sin volcar. De los 3.676 vuelcos de 2023 (DGT), la tabla no dice cuántos empezaron con un volantazo.' } },
    ],
  },
  {
    id: 'CH-08', grupo: 'choques', corto: 'Choque frontal', titulo: 'Choque frontal: de los menos frecuentes y de los que más matan', yo: 'A',
    via: { clase: 'convencional', vmax: 90, vista: 170 }, tras: true, golpe: 'Choque frontal',
    dgt: { n: 8, tipo: 'Colisión frontal', accidentes: 3281, fallecidos: 263, ano: 2023 },
    norma: 'RGC art. 84.1', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ u: -150, v: 50, vel: 90, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'B' }] }), B({ tipo: 'furgo', u: -125, vel: 50 }), C({ sentido: -1, u: -50, vel: 90 })],
        textos: { inicio: 'A va detrás de una furgoneta y quiere adelantar. De frente viene C.', 'A:esperaFrente': 'A no sale: C viene de frente.', 'A:saleAdelantar': 'C ya ha pasado y no viene nadie más. Ahora sí.', 'A:adelantado': 'A vuelve a su carril con sitio de sobra.', fin: 'Si viene alguien, se espera: son unos segundos. En 2023 hubo 3.281 choques frontales con víctimas (DGT), con 263 fallecidos.' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ u: -160, v: 50, vel: 90, atento: false, plan: [{ haz: 'adelanta', a: 'B', mira: false, desiste: false, avisa: 0.6 }] }), B({ tipo: 'furgo', u: -135, vel: 50 }), C({ sentido: -1, u: 57, vel: 90, atento: false })],
        textos: { inicio: 'La misma carretera. A tiene prisa y no comprueba si viene alguien.', 'A:saleAdelantar': 'A sale al carril contrario. C viene de frente.', choque: 'Se acercan muy deprisa: ahí sí se suman las dos velocidades. Pero cada coche pierde la suya, como si diera contra un muro a la velocidad que llevaba.', fin: 'En 2023, 263 fallecidos en 3.281 choques frontales (DGT); 245 de ellos, en carretera. Con dos coches iguales es como un muro a la misma velocidad, no al doble; si uno pesa menos, sale peor parado.' } },
    ],
  },
  {
    id: 'CH-09', grupo: 'choques', corto: 'Contra un obstáculo', titulo: 'Choque contra un obstáculo: un bolardo en un estrechamiento', yo: 'A',
    via: { clase: 'calle', w: 3.5, vmax: 30, vista: 60, obstaculos: [{ tipo: 'bolardo', u: 10, lat: -2.4, id: 'bolardo' }, { tipo: 'bolardo', u: 14, lat: -2.4, id: 'bolardo2' }, { tipo: 'bolardo', u: 18, lat: -2.4, id: 'bolardo3' }] }, tras: true, golpe: 'Choque contra un bolardo',
    dgt: { n: 9, tipo: 'Colisión contra obstáculo o elemento de la vía', accidentes: 2482, fallecidos: 46, ano: 2023 },
    norma: 'RGC arts. 3.1 y 45', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [A({ u: -56, v: 30, vel: 30, plan: [{ cuando: { u: -42 }, haz: 'vel', v: 20, suceso: 'afloja' }, { cuando: { u: -30 }, haz: 'carril', orilla: -0.75, int: false, cede: false, dur: 2.5, suceso: 'aparta' }, { cuando: { u: 24 }, haz: 'carril', orilla: 0, int: false, cede: false, dur: 2.5, suceso: 'vuelve' }] })],
        textos: { inicio: 'Una calle en la que unos bolardos estrechan el carril.', 'A:afloja': 'A los ve de lejos y afloja.', 'A:aparta': 'Se separa un poco, sin salirse de su lado.', 'A:vuelve': 'Pasados los bolardos, vuelve a su sitio.', fin: 'Mirar lejos da tiempo a aflojar y dejar sitio. En 2023 hubo 2.482 choques con víctimas contra un obstáculo (DGT), 1.833 en ciudad.' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [A({ u: -56, v: 30, vel: 30, atento: false, plan: [{ cuando: { u: -36 }, haz: 'vel', v: 30, suceso: 'distraido' }] })],
        textos: { inicio: 'La misma calle, a 30 km/h.', 'A:distraido': 'A aparta la vista de la calle un par de segundos.', choque: 'Da contra el bolardo con una esquina del coche: toda la energía va a una franja estrecha de chapa.', fin: 'En 2023 hubo 2.482 choques de este tipo, con 46 fallecidos (DGT).' } },
    ],
  },
  {
    id: 'CH-10', grupo: 'choques', corto: 'Choque en cadena', titulo: 'Choque múltiple: uno frena y detrás no para nadie', yo: 'A',
    via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 170 }, tras: true, golpe: 'Alcance por detrás', golpes: 2,
    dgt: { n: 10, tipo: 'Colisión múltiple o en caravana', accidentes: 2107, fallecidos: 20, ano: 2023 },
    norma: 'RGC art. 54.1', fuente: FUENTE,
    variantes: [
      { n: 'Cómo se evita', ok: true,
        actores: [B({ u: -40, carril: 1, v: 80, vel: 80, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 3.5, seg: 3, suceso: 'frena' }] }), A({ u: -110, carril: 1, v: 80, vel: 80, distancia: 2.6 }), C({ u: -180, carril: 1, v: 80, vel: 80, distancia: 2.6 })],
        textos: { inicio: 'Van tres coches seguidos y todos dejan distancia.', 'B:frena': 'B se encuentra una retención y frena.', 'A:alcanza': 'A frena poco a poco: así también avisa a C.', 'C:alcanza': 'C hace lo mismo.', fin: 'La distancia de cada uno protege también a los de detrás. En 2023 hubo 2.107 choques múltiples con víctimas (DGT).' } },
      { n: 'El choque', ok: false, espera: 'choque',
        actores: [B({ u: -40, carril: 1, v: 80, vel: 80, plan: [{ cuando: { t: 3 }, haz: 'para', ya: true, dec: 5, suceso: 'frena' }] }), A({ u: -62, carril: 1, v: 80, vel: 80, atento: false }), C({ u: -88, carril: 1, v: 80, vel: 80, atento: false })],
        textos: { inicio: 'Los mismos tres coches, ahora muy pegados.', 'B:frena': 'B frena de golpe.', choque: 'A no puede parar y da a B. C, que va igual de cerca, da después a A.', fin: 'En 2023 hubo 2.107 choques de este tipo, con 20 fallecidos (DGT). La ficha del golpe explica solo el primero.' } },
    ],
  },
];
