// escenas_nieve.js — «Nieve y cotas»: diez escenas con el ambiente de nieve (nieve.js) y las piezas de piezas_autopista.js.
// Los niveles de color salen de la nota de la DGT del 19/11/2026 (FN): hoy son amarillo, naranja, rojo y negro; el «verde» ya no se usa.
// La nieve cambia durante el recorrido por el sitio, no por el tiempo: «cota» dice dónde empieza y «limpia» lo que ya ha pasado la quitanieves.
// Los desniveles y las distancias están acortados para que quepan en la imagen. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, AMARILLO = 0xd9b21c;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, faros: 'cruce', ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, faros: 'cruce', ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, faros: 'cruce', ...x });
const D = x => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, faros: 'cruce', ...x });
const Q = x => ({ id: 'Q', nombre: 'Quitanieves', tipo: 'quitanieves', color: 0xe0630e, faros: 'cruce', ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const AUT = { clase: 'autovia', firme: 'nieve', vista: 180, encuadre: 60 }, CON = { clase: 'convencional', firme: 'nieve', vista: 170, encuadre: 55 };
const FN = 'DGT, niveles por meteorología adversa (19/11/2026): https://www.dgt.es/comunicacion/notas-de-prensa/20261119-actualizacion-estados-de-vialidad-por-meteorologia-adversa/';
const FH = 'DGT, hielo y nieve: https://www.dgt.es/comunicacion/noticias/hielo-y-nieve-con-la-adherencia-al-limite/';
const FQ = 'DGT, campaña de Navidad 2026: https://www.dgt.es/comunicacion/notas-de-prensa/20261217-operacion-especial-navidad-2026-2027/';
const FA = 'AEMET, léxico de montaña (cota de nieve): https://www.aemet.es/documentos/es/conocermas/montana/lexico_montana/Lexico_de_montana.pdf';
const MUROS = (u0, u1, alto = 0.6) => [{ que: 'muroNieve', u0, u1, lado: 1, alto }, { que: 'muroNieve', u0, u1, lado: -1, alto }];

export const GRUPOS_NIEVE = [{ id: 'nieve', nombre: 'Nieve y cotas' }];
export const ESCENAS_NIEVE = [
  {
    id: 'NV-01', grupo: 'nieve', ambiente: 'nieve', corto: 'La cota de nieve', titulo: 'Cota de nieve: subes y empieza a cuajar', via: { ...CON, vmax: 90, vista: 200, pendiente: { sube: 1, pct: 6 } }, cuestaEn: false, yo: 'A', dur: 27,
    norma: 'RGC arts. 45 y 46.1; señal P-34', fuente: FA,
    vial: [{ que: 'cota', u0: -95, u1: 45 }, { que: 'panel', u: -160, ancho: 4.8, paginas: [{ luz: ['nieve'], texto: ['COTA DE NIEVE', '900 m'] }, { luz: ['limite:60'], texto: ['PRECAUCIÓN'] }] }, { que: 'senal', u: -70, tipos: ['P-34'] }, ...MUROS(70, 190, 0.45)],
    variantes: [
      { n: 'Bien: baja según cuaja', ok: true, cola: 3,
        actores: [A({ u: -196, v: 78, vel: 78, plan: [{ cuando: { t: 1.7 }, haz: 'vel', v: 60, suceso: 'panel' }, { cuando: { u: -78 }, haz: 'vel', v: 46, suceso: 'copos' }, { cuando: { u: -12 }, haz: 'vel', v: 32, suceso: 'cuaja' }] }), B({ tipo: 'furgo', color: BLANCO, u: 34, vel: 26, v: 26 }), C({ sentido: -1, u: 120, vel: 35 })],
        textos: { inicio: 'Abajo la carretera está limpia. El panel dice: cota de nieve, 900 metros. A partir de esa altura cae nieve en vez de lluvia.', 'A:panel': 'La carretera sube hasta más de 900 metros: A ya sabe lo que le espera.', 'A:copos': 'Primeros copos. El asfalto empieza a blanquear por los lados.', 'A:cuaja': 'Más arriba ya ha cuajado. A baja a unos 30 y no toca el volante de golpe.', fin: 'La cota es la altura desde la que nieva. Si tu ruta la supera, cuenta con nieve aunque al salir no haya ni un copo.' } },
      { n: 'Mal: sube como si nada', ok: false, espera: 'A:frenazo', cola: 4,
        actores: [A({ u: -196, v: 80, vel: 80, alcance: 58, reac: 1, plan: [marca({ u: -120 }, 'niCaso'), marca({ u: -48 }, 'blanco')] }), B({ tipo: 'furgo', color: BLANCO, u: 36, vel: 22, v: 22 }), C({ sentido: -1, u: 190, vel: 32 })],
        textos: { inicio: 'Abajo la carretera está limpia. El panel dice: cota de nieve, 900 metros.', 'A:niCaso': 'A sigue a 80: «si aquí no nieva».', 'A:blanco': 'En pocos metros la carretera se ha puesto blanca.', 'A:frenazo': 'Una furgoneta despacio. Pisa el freno y el coche casi no responde.', choque: 'Sobre nieve no hay frenada que valga.', fin: 'Cada metro que subes la carretera cambia. La velocidad se baja al ver los primeros copos, no al encontrarse con alguien.' } },
    ],
  },
  {
    id: 'NV-02', grupo: 'nieve', ambiente: 'nieve', corto: 'Nivel amarillo', titulo: 'Nivel amarillo: los camiones, a la derecha y sin adelantar', via: { ...AUT, vmax: 100 }, yo: 'A', dur: 24,
    norma: 'RGC arts. 32.2, 45 y 142', fuente: FN,
    vial: [{ que: 'capa', f: 0.24 }, { que: 'panel', u: -138, paginas: [{ luz: ['amarillo', 'adelantar'], texto: ['NIVEL AMARILLO', 'PRUDENCIA'] }, { luz: ['amarillo'], texto: ['CAMIONES', 'CARRIL DERECHO'] }] }, ...MUROS(-180, 180, 0.3)],
    variantes: [
      { n: 'Bien: el camión se queda', ok: true, cola: 3,
        actores: [A({ nombre: 'A (tú, camión)', tipo: 'camion', color: ROJO, u: -172, v: 72, vel: 72, distancia: 3, plan: [marca({ t: 1.7 }, 'lee'), marca({ u: -40 }, 'queda')] }), B({ tipo: 'furgo', color: BLANCO, u: -84, v: 56, vel: 56 }), C({ carril: 2, u: -262, v: 92, vel: 92 }), D({ u: -20, v: 62, vel: 62 })],
        textos: { inicio: 'Empieza a nevar. El panel enciende el nivel amarillo. A lleva un camión de más de 7.500 kilos.', 'A:lee': 'Para él hay dos normas: carril derecho y no adelantar.', 'A:queda': 'La furgoneta va más despacio, pero A se queda detrás, con distancia.', fin: 'En amarillo los camiones de más de 7.500 kg van por la derecha y no adelantan. Los turismos, con prudencia y a 100 como mucho en autovía.' } },
      { n: 'Mal: el camión adelanta', ok: false, espera: 'C:frenazo', cola: 4,
        actores: [A({ nombre: 'A (tú, camión)', tipo: 'camion', color: ROJO, u: -150, v: 72, vel: 72, plan: [marca({ u: -128 }, 'niCaso'), { cuando: { cerca: ['B', 52] }, haz: 'carril', a: 2, cede: false, avisa: 0.8, dur: 3.4, suceso: 'sale' }] }), B({ tipo: 'furgo', color: BLANCO, u: -84, v: 54, vel: 54 }), C({ carril: 2, u: -242, v: 98, vel: 98, reac: 0.6 }), D({ u: -20, v: 62, vel: 62 })],
        textos: { inicio: 'Empieza a nevar. El panel enciende el nivel amarillo. A lleva un camión de más de 7.500 kilos.', 'A:niCaso': 'A no quiere quedarse detrás de una furgoneta lenta.', 'A:sale': 'Sale a adelantar.', 'C:frenazo': 'Un turismo llegaba por la izquierda: frena sobre la nieve.', choque: 'Sobre la nieve no le da tiempo.', fin: 'Un camión cruzado corta la autovía entera. Por eso en amarillo tienen prohibido adelantar.' } },
    ],
  },
  {
    id: 'NV-03', grupo: 'nieve', ambiente: 'nieve', corto: 'Nivel naranja', titulo: 'Nivel naranja: 60 y todos a la derecha', via: { ...AUT, vmax: 60, apartadero: { u0: -30, u1: 56, w: 4, cuna: 20 } }, yo: 'A', dur: 25,
    norma: 'RGC arts. 32.2, 45 y 142', fuente: FN,
    vial: [{ que: 'capa', f: 0.55 }, { que: 'panel', u: -138, paginas: [{ luz: ['naranja', 'limite:60'], texto: ['NIVEL NARANJA', 'PRECAUCIÓN'] }, { luz: ['naranja', 'camion'], texto: ['CARRIL DERECHO', 'NO ADELANTAR'] }] }, ...MUROS(-180, 180, 0.5)],
    variantes: [
      { n: 'Bien: a 55 y en fila', ok: true, cola: 3,
        actores: [A({ u: -168, v: 56, vel: 56, distancia: 3.2, plan: [marca({ t: 1.7 }, 'lee'), marca({ u: -60 }, 'camion')] }), B({ u: -112, v: 41, vel: 41 }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: VERDE, u: 28, der: 12.4, parado: true, averiado: true, luz: 'emerg' }, { id: 'G', nombre: 'Policía', tipo: 'policia', color: BLANCO, u: 6, der: 12.4, parado: true, averiado: true, luz: 'emerg' }, D({ u: -60, v: 41, vel: 41 })],
        textos: { inicio: 'La nieve cubre parte de la calzada. Panel en naranja, con un 60.', 'A:lee': 'En autovía: todos al carril derecho y nadie adelanta. Turismos y autobuses, a 60 como mucho.', 'A:camion': 'La policía ha apartado a un camión grande: en naranja ya no puede seguir.', fin: 'Naranja: 60 como máximo, por la derecha y sin adelantar. No pasan los camiones de más de 7.500 kg ni los vehículos con remolque.' } },
      { n: 'Mal: a 85 por la izquierda', ok: false, espera: 'A:exceso', cola: 4,
        actores: [A({ carril: 2, u: -172, v: 85, vel: 85, exceso: true, reac: 1, plan: [marca({ u: -128 }, 'niCaso'), { cuando: { u: 0 }, haz: 'carril', a: 1, dur: 3 }] }), B({ u: -112, v: 48, vel: 48 }), D({ u: -60, v: 46, vel: 46 }), C({ u: 62, v: 30, vel: 30, luz: 'emerg' })],
        textos: { inicio: 'La nieve cubre parte de la calzada. Panel en naranja, con un 60.', 'A:niCaso': 'A va a 85 por el carril izquierdo y adelanta a la fila.', 'A:frenazo': 'Al volver a la derecha hay un coche muy despacio. El suyo patina.', choque: 'No consigue parar.', fin: 'Tres errores a la vez: velocidad, carril y adelantar. El carril izquierdo tenía que quedar libre para las quitanieves.' } },
    ],
  },
  {
    id: 'NV-04', grupo: 'nieve', ambiente: 'nieve', corto: 'Nivel rojo: cadenas', titulo: 'Nivel rojo: solo con cadenas o neumáticos de invierno', via: { ...CON, vmax: 50, vista: 130, pendiente: { sube: 1, pct: 7 } }, cuestaEn: false, yo: 'A', dur: 28,
    norma: 'Señal R-412; RGC arts. 45 y 142', fuente: FN,
    vial: [{ que: 'panel', u: -98, ancho: 4.8, paginas: [{ luz: ['rojo', 'cadenas'], texto: ['NIVEL ROJO'] }, { luz: ['limite:30'], texto: ['CADENAS O', 'N. INVIERNO'] }] }, { que: 'senal', u: -78, tipos: ['R-412'] }, ...MUROS(-130, 130, 0.65)],
    variantes: [
      { n: 'Bien: cadenas y a 30', ok: true, cola: 3, vial: [{ que: 'cadenas', en: 'A' }],
        actores: [A({ u: -118, v: 28, vel: 28, distancia: 3, plan: [marca({ t: 2 }, 'cadenas'), marca({ u: -20 }, 'sube')] }), B({ u: -78, v: 26, vel: 26 }), C({ sentido: -1, u: 110, v: 24, vel: 24 })],
        textos: { inicio: 'La calzada está cubierta del todo. Panel en rojo y señal de cadenas obligatorias.', 'A:cadenas': 'A lleva las cadenas en las ruedas que mueven el coche; aquí, las delanteras.', 'A:sube': 'Sube a menos de 30, sin acelerones y con mucha distancia.', fin: 'Rojo: 30 como máximo y solo turismos con cadenas o neumáticos de invierno. Ni camiones de más de 7.500 kg ni autobuses.' } },
      { n: 'Mal: sin nada, y se atasca', ok: false, espera: 'A:atasca', cola: 5,
        actores: [A({ u: -118, v: 40, vel: 40, plan: [marca({ t: 2 }, 'niCaso'), { cuando: { u: -10 }, haz: 'vel', v: 14, suceso: 'patina' }, { cuando: { u: 6 }, haz: 'frena', dec: 1.2, hasta: 0, suceso: 'atasca' }, { haz: 'luces', que: 'emerg' }] }), B({ u: -150, v: 36, vel: 34, reac: 0.9 }), { id: 'Q', nombre: 'Quitanieves', tipo: 'quitanieves', color: 0xe0630e, u: -205, v: 38, vel: 36 }],
        textos: { inicio: 'La calzada está cubierta del todo. Panel en rojo y señal de cadenas obligatorias.', 'A:niCaso': 'A no lleva ni cadenas ni neumáticos de invierno, y sigue.', 'A:patina': 'En la cuesta las ruedas giran y el coche no avanza.', 'A:atasca': 'Se queda parado en medio.', choque: 'El de detrás no puede parar.', fin: 'Ahora nadie puede subir, ni siquiera la quitanieves que venía a limpiar.' } },
    ],
  },
  {
    id: 'NV-05', grupo: 'nieve', ambiente: 'nieve', corto: 'Dónde poner cadenas', titulo: 'Poner las cadenas: fuera de la carretera y antes de necesitarlas', via: { ...CON, vmax: 50, vista: 130, apartadero: { u0: -34, u1: 30, w: 4.4, cuna: 16 } }, yo: 'A', dur: 34,
    norma: 'Señal R-412; RGC arts. 72, 90 y 91', fuente: FQ,
    vial: [{ que: 'capa', f: 0.8 }, { que: 'panel', u: -100, ancho: 4.8, paginas: [{ luz: ['rojo', 'cadenas'], texto: ['CADENAS', 'OBLIGATORIAS'] }] }, { que: 'senal', u: 56, tipos: ['R-412'] }, ...MUROS(60, 130, 0.65), ...MUROS(-130, -70, 0.65)],
    variantes: [
      { n: 'Bien: en el apartadero', ok: true, cola: 3, vial: [{ que: 'cadenas', en: 'A', tras: 'A:puestas' }], gente: [{ tras: 'A:para', mas: 0.7, camino: [[-5.2, 4.3], [-3.0, 4.25], [-2.9, 4.45], [-5.2, 4.3]], vel: 2.9, modelo: 1, chaleco: true, entra: true }],
        actores: [A({ u: -104, v: 38, vel: 38, plan: [{ cuando: { t: 1.7 }, haz: 'vel', v: 19, suceso: 'busca' }, { cuando: { u: -52 }, haz: 'carril', a: 'apartadero', dur: 3.6 }, { haz: 'para', u: -2, seg: 7.5 }, { haz: 'luces', que: null, suceso: 'puestas' }, { haz: 'vel', v: 27 }, { haz: 'carril', a: 1, dur: 3.4, suceso: 'sale' }] }), B({ u: -150, v: 34, vel: 34 }), C({ sentido: -1, u: 120, v: 30, vel: 30 })],
        textos: { inicio: 'Más adelante hacen falta cadenas. A las lleva en el maletero.', 'A:busca': 'Busca un sitio ancho y llano, fuera de la calzada.', 'A:para': 'Con chaleco y lejos del paso de los coches, las coloca en las ruedas motrices, las que mueven el coche.', 'A:puestas': 'Ya están puestas (aquí, en unos segundos; en la realidad se tarda bastante más).', 'A:sale': 'Mira, avisa y sale despacio.', fin: 'Las cadenas van en las ruedas motrices: en muchos coches, las delanteras. Se practica en casa y se ponen antes del tramo difícil.' } },
      { n: 'Mal: en medio del carril', ok: false, espera: 'B:frenazo', cola: 5, gente: [{ tras: 'A:para', mas: 0.7, camino: [[30.5, 0.5], [33, 0.5], [33.1, 0.7]], vel: 3.5, modelo: 1 }],
        actores: [A({ u: -84, v: 34, vel: 34, plan: [marca({ u: -40 }, 'pasa'), { cuando: { u: -8 }, haz: 'para', u: 34, suceso: 'para2' }, { haz: 'luces', que: 'emerg' }] }), B({ u: -158, v: 48, vel: 48, alcance: 30, reac: 1 }), C({ sentido: -1, u: 190, v: 30, vel: 30 })],
        textos: { inicio: 'Más adelante hacen falta cadenas. A las lleva en el maletero.', 'A:pasa': 'Deja atrás el apartadero sin parar.', 'A:para2': 'Las ruedas empiezan a patinar y se para donde está, en su carril.', 'B:frenazo': 'B llega y frena sobre la nieve, con una persona agachada junto a la rueda.', choque: 'No consigue parar a tiempo.', fin: 'Agacharse en la calzada para poner cadenas es jugarse la vida. Se ponen en el apartadero.' } },
    ],
  },
  {
    id: 'NV-06', grupo: 'nieve', ambiente: 'nieve', corto: 'Nivel negro: cerrado', titulo: 'Nivel negro: puerto cerrado', via: { ...CON, vmax: 50, vista: 130, linea: [[Infinity, 'continua']], apartadero: { u0: -30, u1: 4, w: 4.4, cuna: 16 }, senales: [] }, yo: 'A', dur: 26,
    norma: 'RGC arts. 39 y 142; señales R-100 y S-21', fuente: FN,
    vial: [{ que: 'panel', u: -98, ancho: 4.8, paginas: [{ luz: ['negro', 'cerrado'], texto: ['PUERTO', 'CERRADO'] }, { luz: ['negro'], texto: ['NIVEL NEGRO', 'DÉ LA VUELTA'] }] }, { que: 'cierre', u: 26, der0: 0.15, der1: 5.7 }, ...MUROS(-130, -66, 0.8), ...MUROS(34, 130, 1.0)],
    variantes: [
      { n: 'Bien: no pasa', ok: true, cola: 4,
        actores: [A({ u: -112, v: 40, vel: 40, plan: [marca({ t: 1.8 }, 'lee'), { cuando: { u: -88 }, haz: 'vel', v: 18 }, { cuando: { u: -50 }, haz: 'carril', a: 'apartadero', dur: 3.6, suceso: 'aparta' }, { haz: 'para', u: -2, suceso: 'espera2' }] }), Q({ sentido: -1, u: 128, v: 26, vel: 26 }), B({ u: -160, v: 32, vel: 32, plan: [{ cuando: { u: -120 }, haz: 'vel', v: 14 }] })],
        textos: { inicio: 'Panel en negro: el puerto está cerrado. La barrera, bajada.', 'A:lee': 'Negro quiere decir que no pasa nadie, ni con cadenas.', 'A:aparta': 'A se aparta donde no estorba, para dar la vuelta o esperar.', 'A:espera2': 'El paso queda libre para las quitanieves.', fin: 'Con el puerto cerrado se busca otro camino o se espera en un sitio seguro. Antes de salir, se mira el estado de las carreteras.' } },
      { n: 'Mal: rodea la barrera', ok: false, espera: 'A:pisaContinua', cola: 5, limiteTextos: true,
        actores: [A({ u: -112, v: 40, vel: 40, plan: [marca({ t: 1.8 }, 'niCaso'), { cuando: { u: -14 }, haz: 'vel', v: 24 }, { cuando: { u: -8 }, haz: 'carril', a: 'contrario', int: false, dur: 3, cede: false, suceso: 'rodea' }, { cuando: { u: 40 }, haz: 'carril', a: 1, int: false, dur: 3, cede: false }, { cuando: { u: 62 }, haz: 'frena', dec: 1.3, hasta: 0, suceso: 'atasca' }, { haz: 'luces', que: 'emerg' }] })],
        textos: { inicio: 'Panel en negro: el puerto está cerrado. La barrera, bajada.', 'A:niCaso': 'A lleva neumáticos de invierno y se cree que puede.', 'A:rodea': 'Rodea la barrera por el carril contrario.', 'A:atasca': 'Un poco más arriba, la nieve lo para.', fin: 'Atrapado en un tramo cerrado, donde no va a pasar nadie en horas. Con nivel negro no se entra.' } },
    ],
  },
  {
    id: 'NV-07', grupo: 'nieve', ambiente: 'nieve', corto: 'Detrás de la quitanieves', titulo: 'Quitanieves trabajando: detrás y con distancia', via: { ...AUT, vmax: 60 }, yo: 'A', dur: 26,
    norma: 'RGC arts. 32.2, 54.1 y 71.2', fuente: FQ,
    vial: [{ que: 'limpia', en: 'Q', ancho: 3.3 }, { que: 'panel', u: -150, paginas: [{ luz: ['naranja', 'adelantar'], texto: ['QUITANIEVES', 'TRABAJANDO'] }] }, ...MUROS(-180, 180, 0.6)],
    variantes: [
      { n: 'Bien: por lo que ya está limpio', ok: true, cola: 3,
        actores: [A({ u: -170, v: 52, vel: 52, distancia: 5, alcance: 160, plan: [marca({ t: 1.6 }, 've'), marca({ cerca: ['Q', 72] }, 'espera2')] }), Q({ u: -66, v: 34, vel: 34 }), B({ u: -212, v: 50, vel: 50, distancia: 3.5, alcance: 120 })],
        textos: { inicio: 'Una quitanieves va por el carril derecho, a unos 35, con las luces ámbar encendidas.', 'A:ve': 'A levanta el pie desde lejos y se coloca detrás.', 'A:espera2': 'Deja mucho espacio: la máquina echa nieve y sal, y puede parar o recular.', fin: 'Detrás de la quitanieves está la parte más limpia de la carretera. No se la adelanta mientras trabaja.' } },
      { n: 'Mal: la adelanta', ok: false, espera: 'A:frenazo', cola: 5,
        actores: [A({ u: -170, v: 52, vel: 52, reac: 0.9, alcance: 40, plan: [{ cuando: { cerca: ['Q', 82] }, haz: 'carril', a: 2, suceso: 'sale' }, marca({ cerca: ['Q', 26] }, 'honda')] }), Q({ u: -66, v: 32, vel: 32, plan: [{ cuando: { cerca: ['A', 23] }, haz: 'carril', a: 2, cede: false, int: true, avisa: 0.6, dur: 3, suceso: 'seAbre' }] })],
        textos: { inicio: 'Una quitanieves va por el carril derecho, a unos 35, con las luces ámbar encendidas.', 'A:sale': 'A no quiere esperar y sale a adelantarla.', 'A:honda': 'El carril izquierdo está sin limpiar: la nieve es más honda y el coche se mueve.', 'Q:seAbre': 'La quitanieves se abre para limpiar también ese carril.', 'A:frenazo': 'A frena y resbala hacia ella.', choque: 'Contra una máquina así, pierde el coche.', fin: 'El conductor de la máquina ve poco hacia atrás. Y delante de ella la carretera está peor, no mejor.' } },
    ],
  },
  {
    id: 'NV-08', grupo: 'nieve', ambiente: 'nieve', corto: 'Carril izquierdo libre', titulo: 'Dejar libre el carril izquierdo a la quitanieves', via: { ...AUT, vmax: 60 }, yo: 'A', dur: 27,
    norma: 'RGC art. 32.2 (desde el 1/10/2026)', fuente: 'Norma',
    vial: [{ que: 'limpia', en: 'Q', ancho: 3.3 }, { que: 'panel', u: -60, paginas: [{ luz: ['rojo', 'adelantar'], texto: ['CARRIL IZQUIERDO', 'LIBRE'] }] }, ...MUROS(-180, 180, 0.6)],
    variantes: [
      { n: 'Bien: todos a la derecha', ok: true, cola: 2,
        actores: [B({ u: 34, v: 9, vel: 9 }), A({ u: 18, v: 9, vel: 9, plan: [marca({ t: 1.8 }, 'fila'), marca({ cerca: ['Q', 48] }, 'llega')] }), C({ u: 3, v: 9, vel: 9 }), D({ u: -13, v: 9, vel: 9, tipo: 'furgo' }), { id: 'E', nombre: 'E', tipo: 'turismo', color: GRIS, u: -29, v: 9, vel: 9, faros: 'cruce' }, { id: 'F', nombre: 'F', tipo: 'turismo', color: BLANCO, u: 50, v: 9, vel: 9, faros: 'cruce' }, Q({ carril: 2, u: -150, v: 38, vel: 38, plan: [marca({ delante: ['F', 4] }, 'pasa')] })],
        textos: { inicio: 'Cola por la nieve. Todos van por el carril derecho, casi parados.', 'A:fila': 'El izquierdo está vacío y da rabia no usarlo. Pero tiene que quedar libre.', 'A:llega': 'Por ahí llega la quitanieves.', 'Q:pasa': 'Pasa sin frenar y va dejando el carril limpio.', fin: 'Si la quitanieves queda atrapada en la cola, no se limpia nada y no sale nadie. El carril izquierdo se deja libre.' } },
      { n: 'Mal: A se pone a la izquierda', ok: false, espera: 'Q:alcanza', cola: 5,
        actores: [B({ u: 34, v: 9, vel: 9 }), A({ u: 18, v: 9, vel: 9, plan: [{ cuando: { t: 1.8 }, haz: 'carril', a: 2, cede: false, dur: 3.2, suceso: 'sale' }, { haz: 'vel', v: 16 }, { cuando: { delante: ['B', -2] }, haz: 'vel', v: 7, suceso: 'noVuelve' }] }), C({ u: 3, v: 9, vel: 9 }), D({ u: -13, v: 9, vel: 9, tipo: 'furgo' }), { id: 'F', nombre: 'F', tipo: 'turismo', color: BLANCO, u: 50, v: 9, vel: 9, faros: 'cruce' }, { id: 'E', nombre: 'E', tipo: 'turismo', color: GRIS, u: -29, v: 9, vel: 9, faros: 'cruce' }, Q({ carril: 2, u: -150, v: 38, vel: 38, hueco0: 8 })],
        textos: { inicio: 'Cola por la nieve. Todos van por el carril derecho, casi parados.', 'A:sale': 'A se cansa y se pasa al izquierdo para adelantar a la fila.', 'A:noVuelve': 'Ahora nadie puede dejarle sitio para volver.', 'Q:alcanza': 'La quitanieves se queda parada detrás de él.', choque: 'La máquina no puede parar a tiempo.', fin: 'Por ganar tres puestos ha parado a la única que podía sacarlos a todos.' } },
    ],
  },
  {
    id: 'NV-09', grupo: 'nieve', ambiente: 'nieve', corto: 'Neumáticos de invierno', titulo: 'Solo neumáticos de invierno: aquí no valen cadenas', via: { ...AUT, vmax: 60, vista: 160, tunel: { u0: 82, u1: 150 } }, yo: 'A', dur: 25,
    norma: 'Señal R-412b (catálogo de 2025); RGC art. 142', fuente: FN,
    vial: [{ que: 'panel', u: -118, paginas: [{ luz: ['rojo', 'limite:30'], texto: ['SOLO NEUMÁTICOS', 'DE INVIERNO'] }, { luz: ['rojo'], texto: ['TÚNELES', 'SIN CADENAS'] }] }, { que: 'senal', u: -70, tipos: ['R-412b'], lado: 'dos' }, ...MUROS(-160, 70, 0.6)],
    variantes: [
      { n: 'Bien: para donde quiere', ok: true, cola: 3, admite: ['frenazo'],
        actores: [A({ u: -134, v: 29, vel: 29, distancia: 3, plan: [marca({ t: 2 }, 'lee'), marca({ u: -40 }, 'agarra')] }), B({ u: -96, v: 28, vel: 28, plan: [{ cuando: { u: -8 }, haz: 'vel', v: 12 }, { cuando: { u: 16 }, haz: 'vel', v: 28 }] }), C({ carril: 1, u: -58, v: 28, vel: 28 })],
        textos: { inicio: 'Nivel rojo, y varios túneles seguidos. La señal pide neumáticos de invierno, no cadenas.', 'A:lee': 'Dentro de los túneles no hay nieve: en este tramo no se permiten las cadenas.', 'A:agarra': 'A lleva los cuatro de invierno. B frena y él también puede, sin resbalar.', fin: 'La señal R-412 admite cadenas o neumáticos de invierno. La R-412b, solo neumáticos de invierno.' } },
      { n: 'Mal: con neumáticos de verano', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -134, v: 34, vel: 34, atento: false, plan: [marca({ t: 2 }, 'niCaso'), { cuando: { cerca: ['B', 23] }, haz: 'frena', dec: 0.55, hasta: 0, suceso: 'patina' }] }), B({ u: -90, v: 28, vel: 28, plan: [{ cuando: { u: -20 }, haz: 'frena', dec: 1.2, hasta: 0 }] }), C({ carril: 1, u: -48, v: 28, vel: 28, plan: [{ cuando: { u: 20 }, haz: 'vel', v: 10 }] })],
        textos: { inicio: 'Nivel rojo, y varios túneles seguidos. La señal pide neumáticos de invierno, no cadenas.', 'A:niCaso': 'A lleva neumáticos de verano. «Voy despacio y ya está».', 'A:patina': 'B frena. A pisa el freno, pero las ruedas resbalan.', choque: 'Va despacio y aun así lo golpea.', fin: 'Con la goma dura por el frío, ir despacio no basta. Sin el neumático que pide la señal no se entra.' } },
    ],
  },
  {
    id: 'NV-10', grupo: 'nieve', corto: 'Hielo en la sombra', titulo: 'Placa de hielo en una zona de sombra', via: { clase: 'convencional', vmax: 90, vista: 150, encuadre: 45, firme: 'seco', obstaculos: [-26, -13, 0, 12, 25, 38, 51].map((u, i) => ({ tipo: 'arbol', u, lado: 1, fuera: 5.2 + (i % 3) * 0.7, id: 'arbol' + i })) }, yo: 'A', dur: 18,
    norma: 'RGC arts. 45 y 46.1; señal P-34', fuente: FH,
    vial: [{ que: 'hielo', u0: -4, u1: 34, der0: 0.3, der1: 4.6 }, { que: 'senal', u: -92, tipos: ['P-34'] }, { que: 'muroNieve', u0: -22, u1: 60, lado: 1, alto: 0.16, dentro: -0.2 }],
    variantes: [
      { n: 'Bien: llega despacio y no frena', ok: true, cola: 2,
        actores: [A({ u: -146, v: 76, vel: 76, plan: [{ cuando: { t: 1.7 }, haz: 'vel', v: 44, suceso: 'senal' }, marca({ u: -34 }, 'sombra'), marca({ u: 0 }, 'hielo'), { cuando: { u: 40 }, haz: 'vel', v: 62, suceso: 'pasado' }] }), C({ sentido: -1, u: 160, v: 60, vel: 60 })],
        textos: { inicio: 'Mañana fría y despejada. Una señal avisa de hielo o nieve.', 'A:senal': 'A baja la velocidad antes de llegar, en la parte seca.', 'A:sombra': 'Ahí no da el sol: puede quedar hielo aunque el resto esté seco.', 'A:hielo': 'Pisa la placa: suelta el acelerador, no frena y deja el volante recto.', 'A:pasado': 'Ya hay agarre otra vez. Acelera con suavidad.', fin: 'Puentes y sombras son lo primero que se hiela y lo último que se deshiela. Encima del hielo ya no se frena ni se gira.' } },
      { n: 'Mal: frena encima del hielo', ok: false, espera: 'A:frenaHielo', cola: 5,
        actores: [A({ u: -146, v: 84, vel: 84, atento: false, saleVia: { u: 22, lado: 'der' }, plan: [marca({ u: -100 }, 'niCaso'), marca({ u: -3 }, 'frenaHielo')] }), C({ sentido: -1, u: 220, v: 60, vel: 60 })],
        textos: { inicio: 'Mañana fría y despejada. Una señal avisa de hielo o nieve.', 'A:niCaso': 'Hace sol y el asfalto está seco. A no afloja.', 'A:frenaHielo': 'Pisa la placa, se asusta y frena.', 'A:saleVia': 'Las ruedas se deslizan y el coche ya no obedece al volante.', choque: 'Acaba contra los árboles.', fin: 'El hielo no se ve: la calzada solo parece mojada. La velocidad se baja antes, en lo seco.' } },
    ],
  },
];
