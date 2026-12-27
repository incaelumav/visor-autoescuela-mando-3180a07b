// escenas_fisica.js — grupo «Viento, agua, carga y vehículos grandes» (F-01 a F-10; grupo 17 de GRUPOS_de_casos.md). Motor: tramos.js (esc.via).
// Los casos salen de catalogo_3_resto_y_fisica.md (fichas FIS-… y NOR-…) y de CAMBIOS_reglamento_2025_2026.md. Textos propios.
// Las cifras y los desplazamientos son ORIENTATIVOS: enseñan el efecto, no lo calculan. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// espera: suceso que tiene que darse en una versión «mal»; admite: sucesos de apuro que en una versión «bien» son parte de la lección.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const K = x => ({ id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });      // solo apunta un suceso, para el texto
const CONV = { clase: 'convencional', vmax: 90, vista: 150 };
const AUTOVIA = { clase: 'autovia', carriles: 2, vmax: 120, vista: 180 };
const FIS = 'Física (ilustrativo)';

export const GRUPOS_FISICA = [{ id: 'fisica', nombre: 'Viento, agua, carga y vehículos grandes' }];
export const ESCENAS_FISICA = [
  {
    id: 'F-01', grupo: 'fisica', corto: 'Salir a viento abierto', titulo: 'Se acaba el resguardo y el viento pega de golpe', via: { ...AUTOVIA, vista: 160, viento: { de: 'der', a: 1.9, zona: [-20, 600] } }, yo: 'A', dur: 13,
    norma: 'Efecto físico. Se apoya en RGC arts. 45 y 46.1', fuente: FIS,
    variantes: [
      { n: 'Bien: llega más despacio y con las dos manos', ok: true,
        actores: [A({ u: -130, vel: 90, manos: 0.2, firmeza: 2.6, plan: [{ cuando: { u: -80 }, haz: 'vel', v: 80, suceso: 'manga' }, marca({ u: -20 }, 'racha')] })],
        textos: { inicio: 'La autovía va resguardada del viento. Más adelante el terreno se abre.', 'A:manga': 'A ve la señal de viento transversal. Levanta el pie y coge el volante con las dos manos.', 'A:racha': 'Se acaba el resguardo: el viento entra de golpe por la derecha. A corrige suave.', fin: 'El coche apenas se ha movido. Al salir de un túnel o de detrás de unos edificios, espera siempre el golpe de viento.' } },
      { n: 'Mal: a 120 y con una mano', ok: false, espera: 'A:seDesvia',
        actores: [A({ u: -160, vel: 120, manos: 1.3, firmeza: 0.85, plan: [marca({ u: -20 }, 'racha')] })],
        textos: { inicio: 'La autovía va resguardada del viento. A va a 120, relajado y con una mano.', 'A:racha': 'Se acaba el resguardo: el viento entra de golpe por la derecha.', 'A:seDesvia': 'El coche se va hacia la izquierda más de medio metro antes de que A reaccione.', fin: 'Con un coche al lado, ese desvío sería un choque. Menos velocidad da más tiempo para corregir.' } },
    ],
  },
  {
    id: 'F-02', grupo: 'fisica', corto: 'Furgoneta y viento', titulo: 'Furgoneta vacía con viento lateral en carretera', via: { ...CONV, linea: [[Infinity, 'continua']], viento: { de: 'der', a: 1.7, zona: [-40, 500] } }, yo: 'A', dur: 14,
    norma: 'Efecto físico. Se apoya en RGC arts. 45 y 46.1', fuente: FIS,
    variantes: [
      { n: 'Bien: despacio y sin acercarse al centro', ok: true,
        actores: [A({ tipo: 'furgo', u: -120, vel: 60, orilla: 0.25, manos: 0.2, firmeza: 2.6, plan: [marca({ u: -40 }, 'racha')] }), C({ sentido: -1, u: 130, vel: 80 })],
        textos: { inicio: 'A lleva una furgoneta vacía: mucho costado y poco peso. Es de lo que más mueve el viento.', 'A:racha': 'Zona abierta. A ya venía a 60, con las dos manos y algo a la derecha.', fin: 'C se cruza sin problema. Furgonetas, caravanas y motos necesitan más margen que un turismo bajo.' } },
      { n: 'Mal: a 80 y pegada al centro', ok: false, espera: 'A:pisaContinua',
        actores: [A({ tipo: 'furgo', u: -145, vel: 80, orilla: -0.4, manos: 1.2, firmeza: 0.9, plan: [marca({ u: -40 }, 'racha')] }), C({ sentido: -1, u: 190, vel: 80 })],
        textos: { inicio: 'A lleva una furgoneta vacía. Va a 80 y cerca de la línea central.', 'A:racha': 'Zona abierta: la racha coge todo el costado.', 'A:pisaContinua': 'La furgoneta cruza la línea continua y pisa el carril contrario.', choque: 'C venía por ese carril.', fin: 'La velocidad que vale para un turismo puede ser demasiada para una furgoneta con viento.' } },
    ],
  },
  {
    id: 'F-03', grupo: 'fisica', corto: 'Ciclista con viento', titulo: 'Adelantar a un ciclista con viento de lado', via: { ...CONV, vista: 160, viento: { de: 'der', a: 0.9 } }, yo: 'A', dur: 20,
    norma: 'RGC art. 85.4 (desde el 1/10/2026)', fuente: 'Norma y física (ilustrativo)',
    variantes: [
      { n: 'Bien: 70 como mucho y de sobra al lado', ok: true,
        actores: [A({ u: -120, v: 50, vel: 70, manos: 0.2, firmeza: 2.4, plan: [{ haz: 'adelanta', a: 'B', lateral: 2.6, vel: 65 }] }), B({ nombre: 'Ciclista', tipo: 'ciclista', color: NARANJA, u: -70, vel: 20, orilla: 1.1, manos: 0.3, firmeza: 2 })],
        textos: { inicio: 'El viento sopla desde la derecha y empuja al ciclista hacia el carril de A.', 'A:saleAdelantar': 'A sale con mucho sitio al lado. El mínimo es 1,5 metros; con viento, mejor más.', 'A:alLado': 'Va a 65. La vía es de 90: el máximo para adelantarlo es 70.', 'A:adelantado': 'Vuelve cuando el ciclista ya queda atrás.', fin: 'Con viento el ciclista no va recto: el hueco extra es para su bandazo.' } },
      { n: 'Mal: rozando y a 90', ok: false, espera: 'A:pasaCerca',
        actores: [A({ u: -150, vel: 90, manos: 0.4, plan: [{ haz: 'adelanta', a: 'B', lateral: 0.8, vel: 90, mira: false, avisa: 0.6 }] }), B({ nombre: 'Ciclista', tipo: 'ciclista', color: NARANJA, u: -60, vel: 20, orilla: 0.9, manos: 0.3, firmeza: 2 })],
        textos: { inicio: 'El viento sopla desde la derecha y empuja al ciclista hacia el carril de A.', 'A:saleAdelantar': 'A se aparta lo justo y no afloja.', 'A:pasaCerca': 'Pasa a menos de metro y medio y a 90. Un bandazo del ciclista y lo toca.', choque: 'El bandazo ha bastado.', fin: 'Dos faltas a la vez: menos de 1,5 metros y más de 70 en una vía de 90.' } },
    ],
  },
  {
    id: 'F-04', grupo: 'fisica', corto: 'Al lado del camión', titulo: 'No te quedes al lado de un camión', via: { ...AUTOVIA }, yo: 'A', dur: 18,
    norma: 'Ángulos muertos (la forma de la zona es orientativa)', fuente: 'Consejo de seguridad',
    variantes: [
      { n: 'Bien: lo pasa sin quedarse al lado', ok: true,
        actores: [A({ u: -150, carril: 2, vel: 115 }), K({ u: -80, vel: 80, plan: [{ cuando: { t: 7.5 }, haz: 'carril', a: 2 }] }), B({ tipo: 'furgo', color: BLANCO, u: 40, vel: 68 })],
        textos: { inicio: 'El camión va a alcanzar a una furgoneta. Pronto querrá cambiar de carril.', 'K:cambia0': 'El camión sale cuando A ya está delante y a la vista.', fin: 'Si no ves la cara del conductor en su espejo, él no te ve a ti. Pasa sin entretenerte o quédate detrás.' } },
      { n: 'Mal: se queda en el ángulo muerto', ok: false, espera: 'choque',
        actores: [A({ u: -86, carril: 2, vel: 80, atento: false }), K({ u: -80, vel: 80, plan: [{ cuando: { t: 4 }, haz: 'carril', a: 2, cede: false }] }), B({ tipo: 'furgo', color: BLANCO, u: 40, vel: 68 })],
        textos: { inicio: 'A va en paralelo con el camión, a su misma velocidad.', 'K:cambia0': 'El camionero mira el espejo, no ve a nadie y empieza a salir.', choque: 'A estaba justo donde el espejo no llega.', fin: 'El camionero tenía que asegurarse. Pero quedarse a su lado es ponerse donde no te ve.' } },
    ],
  },
  {
    id: 'F-05', grupo: 'fisica', corto: 'Balsa de agua', titulo: 'Aquaplaning: el coche flota sobre el agua', via: { ...AUTOVIA, firme: 'mojado', vista: 160, senales: [{ tipo: 'P-19', u: -90, s: 1 }] }, yo: 'A', dur: 15,
    norma: 'RGC arts. 45 y 46.1.g. La manera de reaccionar es un consejo, no una norma', fuente: FIS,
    variantes: [
      { n: 'Bien: afloja antes y no frena encima', ok: true,
        actores: [A({ u: -150, v: 90, vel: 90, plan: [{ cuando: { u: -110 }, haz: 'vel', v: 65, suceso: 'afloja1' }, marca({ u: 0 }, 'agua'), marca({ u: 30 }, 'agarra')] }), B({ u: -190, carril: 2, vel: 90 })],
        textos: { inicio: 'Ha llovido mucho y hay agua acumulada más adelante.', 'A:afloja1': 'A levanta el pie antes de llegar, sin frenar de golpe.', 'A:agua': 'Pisa el agua a unos 65: volante recto y nada de freno.', 'A:agarra': 'El dibujo ha podido echar el agua fuera. El coche sigue agarrado.', fin: 'Cuanto más deprisa, menos tiempo tiene la rueda para apartar el agua. Ruedas con dibujo y con su presión, siempre.' } },
      { n: 'Mal: entra a 120 y da un volantazo', ok: false, espera: 'B:frenazo',
        actores: [A({ u: -175, vel: 120, atento: false, plan: [marca({ u: 0 }, 'flota'), { cuando: { u: 32 }, haz: 'carril', a: 2, orilla: 0.2, int: false, cede: false, dur: 1.6, suceso: 'volantazo', sigue: true }, { haz: 'frena', dec: 4, hasta: 30 }] }), B({ u: -200, carril: 2, vel: 118, distancia: 1, reac: 0.5 })],
        textos: { inicio: 'Ha llovido mucho y hay agua acumulada. A no afloja.', 'A:flota': 'El agua levanta las ruedas: ni el volante ni el freno responden.', 'A:volantazo': 'A gira y frena. Al recuperar el agarre, el coche sale disparado al otro carril.', 'B:frenazo': 'B iba por ese carril y tiene que clavar los frenos.', choque: 'B no consigue parar a tiempo.', fin: 'Si el coche flota: volante recto, levantar el pie poco a poco y esperar. A qué velocidad pasa depende del agua y de la rueda.' } },
    ],
  },
  {
    id: 'F-06', grupo: 'fisica', corto: 'Reventón de rueda', titulo: 'Revienta una rueda a 110', via: { ...AUTOVIA }, yo: 'A', dur: 27,
    norma: 'Después de parar, RGC art. 130. Cómo sujetar el coche es un consejo de seguridad', fuente: 'Consejo de seguridad',
    variantes: [
      { n: 'Bien: sujeta, no frena y sale al arcén', ok: true,
        actores: [A({ u: -178, vel: 110, averiado: true, plan: [marca({ u: -135 }, 'revienta'), { haz: 'carril', orilla: -0.35, int: false, dur: 1.8, cede: false }, { haz: 'luces', que: 'emerg', suceso: 'emergencia' }, { haz: 'frena', dec: 2.4, hasta: 60 }, { haz: 'carril', a: 'arcen', orilla: 0.2, int: false, cede: false, dur: 3.2, suceso: 'arcen' }, { haz: 'para', ya: true, dec: 2.6 }] }), B({ u: -243, carril: 2, vel: 105 })],
        textos: { inicio: 'A va a 110 por el carril derecho.', 'A:revienta': 'Revienta la rueda delantera izquierda. El coche tira hacia ese lado: volante firme, con las dos manos.', 'A:emergencia': 'Luces de emergencia. Sin pisar fuerte el freno, el coche va perdiendo velocidad.', 'A:arcen': 'Ya despacio, sale al arcén.', 'A:para': 'Parado fuera de los carriles.', fin: 'Primero sujetar. Después perder velocidad poco a poco. Lo último, apartarse.' } },
      { n: 'Mal: pisa el freno a fondo', ok: false, espera: 'choque',
        actores: [A({ u: -150, vel: 110, atento: false, averiado: true, plan: [marca({ u: -90 }, 'revienta'), { cuando: { tras: 'A:revienta', mas: 0.8 }, haz: 'frena', dec: 6.5, hasta: 70, suceso: 'pisa' }, { haz: 'carril', a: 2, orilla: 0, int: false, cede: false, dur: 1.4, suceso: 'seVa', sigue: true }, { haz: 'frena', dec: 6, hasta: 0 }] }), B({ u: -200, carril: 2, vel: 115, distancia: 0.8 })],
        textos: { inicio: 'A va a 110 por el carril derecho. B se acerca por el izquierdo.', 'A:revienta': 'Revienta la rueda delantera izquierda.', 'A:pisa': 'A se asusta y clava el freno.', 'A:seVa': 'Al frenar fuerte, el coche tira todavía más y se cruza al carril izquierdo.', choque: 'B se lo encuentra delante, casi parado.', fin: 'El freno a fondo es la reacción natural y la peor. Sujetar y dejar que el coche pierda velocidad.' } },
    ],
  },
  {
    id: 'F-07', grupo: 'fisica', corto: 'Pegado al camión', titulo: 'Detrás de un camión no ves lo que pasa delante', via: { ...AUTOVIA }, yo: 'A', dur: 20,
    norma: 'RGC arts. 45 y 54.1', fuente: 'Norma y consejo de seguridad',
    variantes: [
      { n: 'Bien: a tres segundos', ok: true,
        actores: [A({ u: -150, v: 80, vel: 80, distancia: 3 }), K({ u: -60, vel: 80, plan: [{ cuando: { t: 4 }, haz: 'frena', dec: 3.4, hasta: 20, suceso: 'frenaK' }] })],
        textos: { inicio: 'A deja mucho sitio con el camión. Así ve sus espejos y algo de lo que hay delante.', 'K:frenaK': 'El tráfico se para y el camión frena.', 'A:alcanza': 'A tiene metros de sobra: frena suave.', fin: 'Detrás de un vehículo que tapa la vista hace falta más distancia, no menos. Los tres segundos son un consejo.' } },
      { n: 'Mal: a ocho metros', ok: false, espera: 'choque',
        actores: [A({ u: -87, v: 80, vel: 80, distancia: 0.3, hueco0: 1, reac: 1.2, alcance: 7.5 }), K({ u: -60, vel: 80, plan: [{ cuando: { t: 4 }, haz: 'frena', dec: 4.2, hasta: 0, suceso: 'frenaK' }] })],
        textos: { inicio: 'A va pegado al camión. Solo ve las puertas de atrás.', 'K:frenaK': 'Delante hay un atasco. El camionero lo ve y frena; A no sabe nada.', choque: 'A se da cuenta tarde y se mete debajo de la trasera.', fin: 'Pegado no ves, y además el camionero tampoco te ve a ti.' } },
    ],
  },
  {
    id: 'F-08', grupo: 'fisica', ambiente: 'nieve', corto: 'Nieve en autovía', titulo: 'Autovía con nieve: todos a la derecha', via: { ...AUTOVIA, firme: 'nieve', vmax: 80, vista: 130 }, yo: 'A', dur: 24,
    norma: 'RGC art. 32.2 (desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: en fila y sin adelantar', ok: true,
        actores: [A({ u: -90, v: 40, vel: 45, distancia: 3 }), B({ tipo: 'furgo', color: BLANCO, u: -45, vel: 38 }), { id: 'U', nombre: 'Ambulancia', tipo: 'ambulancia', color: BLANCO, u: -190, carril: 2, vel: 65, plan: [marca({ cerca: ['A', 45] }, 'llega')] }],
        textos: { inicio: 'La calzada está cubierta de nieve. A va detrás de una furgoneta lenta y se queda detrás.', 'U:llega': 'Por la izquierda viene una ambulancia y encuentra el carril libre.', fin: 'Con la calzada difícil por la nieve está prohibido adelantar. El carril izquierdo se deja para emergencias y quitanieves.' } },
      { n: 'Mal: sale a adelantar', ok: false, espera: 'U:alcanza',
        actores: [A({ u: -90, v: 40, vel: 50, plan: [{ haz: 'adelanta', a: 'B', vel: 46, mira: false, suceso: 'sale' }] }), B({ tipo: 'furgo', color: BLANCO, u: -55, vel: 36 }), { id: 'U', nombre: 'Ambulancia', tipo: 'ambulancia', color: BLANCO, u: -200, carril: 2, vel: 70, distancia: 2 }],
        textos: { inicio: 'La calzada está cubierta de nieve. A se cansa de ir detrás de una furgoneta lenta.', 'A:sale': 'A sale al carril izquierdo, que tenía que quedar libre.', 'U:alcanza': 'La ambulancia se lo encuentra en medio y tiene que frenar sobre la nieve.', choque: 'Sobre nieve no se para a tiempo.', fin: 'A ha ganado un puesto y ha frenado a una ambulancia. Con nieve no se adelanta.' } },
    ],
  },
  {
    id: 'F-09', grupo: 'fisica', ambiente: 'lluvia', corto: 'Nube de agua', titulo: 'La cortina de agua que levanta un camión', via: { ...AUTOVIA, firme: 'mojado', vista: 200 }, yo: 'A', dur: 22,
    norma: 'RGC arts. 45, 46.1.k y 106.1', fuente: 'Norma y física (ilustrativo)',
    variantes: [
      { n: 'Bien: se queda detrás hasta ver', ok: true,
        actores: [A({ u: -165, v: 70, vel: 100, distancia: 2, plan: [{ cuando: { tras: 'C:sigue', mas: 0.5 }, haz: 'adelanta', a: 'K', vel: 98 }] }), K({ u: -90, vel: 62 }), C({ u: -65, carril: 2, vel: 80, plan: [marca({ delante: ['K', 29] }, 'sigue')] })],
        textos: { inicio: 'Llueve fuerte. El camión levanta una nube que tapa el carril izquierdo.', 'C:sigue': 'Ahí dentro iba C, más lento. A no lo veía bien y por eso ha esperado.', 'A:saleAdelantar': 'Ahora ve el carril despejado: sale, con las luces de cruce y sin prisa.', 'A:adelantado': 'Vuelve a la derecha con hueco.', fin: 'Dentro de la nube conduces a ciegas uno o dos segundos (cifra orientativa). Entra solo si antes has visto que está libre.' } },
      { n: 'Mal: se mete a 120 sin ver', ok: false, espera: 'A:frenazo',
        actores: [A({ u: -200, carril: 2, vel: 120, alcance: 38, distancia: 1 }), K({ u: -90, vel: 75 }), C({ u: -62, carril: 2, vel: 72 })],
        textos: { inicio: 'Llueve fuerte. El camión levanta una nube que tapa el carril izquierdo. A va a 120.', 'A:frenazo': 'Dentro de la nube aparece C, mucho más lento. A frena a fondo sobre mojado.', choque: 'No hay sitio.', fin: 'El límite de 120 es para buen tiempo. Hay que poder parar en lo que se ve.' } },
    ],
  },
  {
    id: 'F-10', grupo: 'fisica', corto: 'Camión que entra', titulo: 'Un camión cargado se incorpora: le cuesta coger velocidad', via: { ...AUTOVIA, aceleracion: { u0: -60, u1: 110, cuna: 60 } }, yo: 'A', dur: 20,
    norma: 'RGC arts. 72.1, 72.4, 73.1 y 57.1.d', fuente: 'Norma y consejo de seguridad',
    variantes: [
      { n: 'Bien: le deja el carril derecho', ok: true,
        actores: [A({ u: -185, vel: 100, plan: [{ cuando: { t: 1.5 }, haz: 'carril', a: 2 }] }), K({ u: -45, carril: 'acel', v: 50, vel: 75, plan: [{ cuando: { t: 3 }, haz: 'carril', a: 1, ajusta: true }] })],
        textos: { inicio: 'Un camión cargado entra por el carril de aceleración. Va a 50 y tarda en ganar velocidad.', 'A:cambia0': 'A mira, avisa y se pasa al carril izquierdo.', 'K:cambia0': 'El camión entra sin agobios.', fin: 'La obligación de ceder es del camión. Pero facilitarle la entrada, si puedes, también es obligación.' } },
      { n: 'Mal: entra sin ceder y A no lo prevé', ok: false, espera: 'A:frenazo',
        actores: [A({ u: -165, vel: 120, distancia: 1 }), K({ u: -30, carril: 'acel', v: 45, vel: 70, plan: [{ cuando: { t: 1.6 }, haz: 'carril', a: 1, cede: false, dur: 3 }] })],
        textos: { inicio: 'Un camión cargado entra a 45. A viene a 120 y no levanta el pie.', 'K:cambia0': 'El camión se mete sin esperar hueco. Lo hace mal: tenía que ceder.', 'A:frenazo': 'A lo tiene encima en dos segundos y frena a fondo.', choque: 'No le ha dado tiempo.', fin: 'Tener preferencia no te salva del golpe. Un camión lento entrando se ve venir: afloja o cambia de carril a tiempo.' } },
    ],
  },
];
