// escenas_peatones.js — las 10 escenas del grupo «Peatones» (P-01 a P-10), hechas sobre el motor de cruces (cruces.js).
// Quien va a pie es un actor más: anda por la acera, espera en el bordillo y cruza en perpendicular (ruta: { cruza, lado, … },
// ver creaRutaPie en cruces.js). Los casos salen de Autoescuela\catalogo_1_preferencia.md (fichas PRE-027, PRE-040 y PRE-091 a
// PRE-101) y de catalogo_3_resto_y_fisica.md (NOR-071 y NOR-072), cotejadas con el Reglamento General de Circulación vigente
// desde el 1/10/2026. Cada escena cita su artículo tal como está en esas fichas.
// Brazos: 0 este, 1 norte, 2 oeste, 3 sur. lado: 'der' | 'izq' = de qué acera sale quien cruza, vista por el conductor que
// llega al cruce por esa calle. dLin: metros hasta la línea (el coche) o hasta el bordillo (quien va a pie) al empezar.
// Los textos son propios. ES UN PROTOTIPO PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA: donde la norma no trata el
// caso de forma expresa o la ficha lo da como interpretación, el texto de la escena lo dice («pendiente de confirmar»).
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, MORADO = 0x8a5fc7;
const SUR = 3, ESTE = 0, NORTE = 1, OESTE = 2;
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const B = (ruta, x = {}) => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ruta, ...x });
// quien cruza a pie
const P = (ruta, x = {}) => ({ id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, ruta, ...x });
// vehículo aparcado: no se mueve (brazo, metros al centro del cruce, 'llega' | 'sale' = en qué mitad de la calle; siempre en el carril de la derecha)
const aparcado = (id, tipo, color, brazo, a, sentido) => ({ id, nombre: tipo === 'furgo' ? 'Furgoneta aparcada' : 'Coche aparcado', tipo, color, ruta: { fijo: { brazo, a, sentido } } });
// calle con preferencia (la otra lleva ceda): para que la escena trate solo del peatón
const CEDA_EO = ['ceda', '', 'ceda', ''], CEDA_NS = ['', 'ceda', '', 'ceda'];

export const GRUPOS_PEATONES = [{ id: 'peatones', nombre: 'Peatones' }];

export const ESCENAS_PEATONES = [
  {
    id: 'P-01', grupo: 'peatones', corto: 'Paso sin semáforo', titulo: 'Paso de peatones sin semáforo', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, pasos: true, senal: CEDA_EO },
    norma: 'RGC arts. 65.1.a y 46.1.b; marca M-4.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: lo ve llegar y para', ok: true,
        actores: [A({ entra: SUR }, { dLin: 62 }), B({ entra: SUR }, { dLin: 80 }), P({ cruza: SUR, lado: 'der' }, { dLin: 7.5 })],
        textos: { inicio: 'Calle con paso de peatones sin semáforo. Una persona va por la acera hacia el paso.', 'A:cedePeaton': 'A la ve acercarse al paso y levanta el pie con tiempo.', 'A:para': 'Se detiene antes de la línea. B, detrás, también.', 'P:entra': 'La persona cruza tranquila: ha visto que el coche paraba.', 'A:entra': 'Cuando ha salido de su camino, A sigue.', fin: 'En un paso de peatones sin semáforo se deja pasar a quien cruza y a quien se dispone a cruzar.' } },
      { n: 'Mal: frena cuando ya lo tiene delante', ok: false,
        actores: [A({ entra: SUR }, { dLin: 62, cedePie: false, reac: 2.4 }), B({ entra: SUR }, { dLin: 80 }), P({ cruza: SUR, lado: 'der' }, { dLin: 2.5 })],
        textos: { inicio: 'Calle con paso de peatones sin semáforo. Una persona va por la acera hacia el paso.', 'P:entra': 'La persona baja a la calzada. A no se lo esperaba: no había mirado a la acera.', 'A:frenazo': 'Cuando reacciona, la tiene delante: frena a fondo.', 'A:entra': 'No la ha tocado, pero el susto se lo han llevado los dos.', fin: 'No ha habido golpe, pero está mal hecho: al paso se llega mirando las aceras y a una velocidad que permita parar sin sustos.' } },
    ],
  },
  {
    id: 'P-02', grupo: 'peatones', corto: 'Giro a la derecha', titulo: 'Girar a la derecha con gente cruzando, sin paso pintado', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1 },
    norma: 'RGC art. 65.1.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a que crucen', ok: true,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 38 }), P({ cruza: ESTE, lado: 'der' }, { dLin: -0.2, vel: { anda: 4 } }),
          { id: 'Q', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto4', color: MORADO, ruta: { cruza: ESTE, lado: 'der', a: 11.7 }, dLin: -1.4, vel: { anda: 4 } }],
        textos: { inicio: 'A va a girar a la derecha. Dos personas cruzan la calle a la que va a entrar. No hay paso de peatones pintado.', 'A:cedePeaton': 'A señaliza, reduce y ve a la gente cruzando.', 'A:gira': 'Empieza el giro muy despacio y se queda antes de cortarles el camino.', 'P:sale': 'Ya han pasado: A termina el giro.', fin: 'Al girar para entrar en otra calle se deja pasar a los peatones que la están cruzando, aunque no haya paso pintado.' } },
      { n: 'Mal: «aquí no hay paso»', ok: false,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 40, cedePie: 'nunca' }), P({ cruza: ESTE, lado: 'der' }, { dLin: -0.2, vel: { anda: 4 } }),
          { id: 'Q', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto4', color: MORADO, ruta: { cruza: ESTE, lado: 'der', a: 11.7 }, dLin: -1.4, vel: { anda: 4 } }],
        textos: { inicio: 'A va a girar a la derecha. Dos personas cruzan la calle a la que va a entrar. No hay paso de peatones pintado.', 'A:gira': 'A gira sin esperar: «no hay paso de cebra, así que paso yo».', 'A:frenazo': 'Se los encuentra delante y tiene que frenar en seco, ya dentro de la calle.', fin: 'La preferencia del peatón al que te encuentras cruzando la calle a la que giras no depende de que haya paso pintado.' } },
    ],
  },
  {
    id: 'P-03', grupo: 'peatones', corto: 'Giro a la izquierda', titulo: 'Girar a la izquierda con verde: el que viene de frente y el peatón', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, pasos: true, semaforo: { ciclo: [{ dur: 24, verde: [NORTE, SUR] }, { dur: 14, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2 } },
    norma: 'RGC arts. 74.1 y 65.1.a y b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a los dos', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 50 }), B({ entra: NORTE }, { dLin: 78 }), P({ cruza: OESTE, lado: 'izq', antes: 14 }, { dLin: 10 })],
        textos: { inicio: 'A tiene verde y va a girar a su izquierda. De frente viene B, también con verde. Los peatones de la calle a la que va A tienen verde a la vez.', 'A:cedeCentro': 'A avanza despacio hasta el centro: tiene que dejar pasar a B.', 'B:sale': 'Pasa B. Pero una persona cruza por el paso de la calle a la que A va a entrar.', 'A:para': 'A espera en el centro, sin estorbar a nadie, hasta que la persona deja libre su camino.', 'A:gira': 'Ahora sí: A gira.', fin: 'El verde no da paso sobre todos: al girar se cede al que viene de frente y a los peatones que cruzan la calle a la que se entra.' } },
      { n: 'Mal: solo mira al coche', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 50, veA: 3 }), B({ entra: NORTE }, { dLin: 78 }), P({ cruza: OESTE, lado: 'izq', antes: 14 }, { dLin: 13.5, atento: false })],
        textos: { inicio: 'A tiene verde y va a girar a su izquierda. De frente viene B, también con verde. Los peatones de la calle a la que va A tienen verde a la vez.', 'A:cedeCentro': 'A espera en el centro mirando solo a B.', 'A:gira': 'En cuanto pasa B, A gira deprisa para aprovechar el hueco.', choque: 'Se encuentra a una persona en el paso y frena tarde: atropello. El peatón cruzaba con su semáforo en verde.', fin: 'Antes de arrancar para girar hay que mirar también el paso de peatones de la calle a la que se entra.' } },
    ],
  },
  {
    id: 'P-04', grupo: 'peatones', corto: 'Verde, pero aún cruza', titulo: 'Se pone verde y todavía hay alguien cruzando', yo: 'A',
    cruce: { forma: 'cruz', carriles: { eo: 2, ns: 1 }, pasos: true, semaforo: { ciclo: [{ dur: 14, verde: [NORTE, SUR] }, { dur: 24, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2, t0: 11 } },
    norma: 'RGC arts. 65.1.a, 46.1.a y 121.1; anexo I, 4.1.b y 4.2.e (el verde da paso: pendiente de confirmar)', fuente: 'Norma e interpretación',
    variantes: [
      { n: 'Bien: nadie arranca', ok: true,
        actores: [A({ entra: ESTE, cEnt: 1 }, { dLin: 2.6, v0: 0, hastaAcera: true }),
          { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, ruta: { entra: ESTE, cEnt: 0 }, dLin: 3.1, v0: 0, hastaAcera: true },
          P({ cruza: ESTE, lado: 'izq' }, { nombre: 'Señora mayor', modelo: 'mayor', dLin: -8.2, vel: { anda: 2.9 } })],
        textos: { inicio: 'A y una furgoneta esperan en rojo. Una señora mayor empezó a cruzar con su verde y va por la mitad.', 'sem:verde0': 'Se pone verde para los coches y la señora aún no ha terminado. Nadie arranca.', 'P:sale': 'La señora llega a la otra acera.', 'A:entra': 'Ahora sí, salen los dos.', fin: 'Aunque esté verde, si queda alguien cruzando se espera a que termine.' } },
      { n: 'Mal: arranca mirando solo al semáforo', ok: false,
        actores: [A({ entra: ESTE, cEnt: 1 }, { dLin: 2.6, v0: 0, atento: false }),
          { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, ruta: { entra: ESTE, cEnt: 0 }, dLin: 3.1, v0: 0, hastaAcera: true },
          P({ cruza: ESTE, lado: 'izq' }, { nombre: 'Señora mayor', modelo: 'mayor', dLin: -8.2, vel: { anda: 2.9 }, atento: false })],
        textos: { inicio: 'A y una furgoneta esperan en rojo. Una señora mayor empezó a cruzar con su verde y va por la mitad.', 'sem:verde0': 'Se pone verde. La furgoneta no se mueve: su conductor ve a la señora. A no la ve: la furgoneta se la tapa.', 'A:noCedePeaton': 'A arranca mirando solo al semáforo.', choque: 'Atropello. La señora salía de delante de la furgoneta.', fin: 'Si con el verde el de al lado no arranca, es por algo. Antes de salir se mira el paso entero.' } },
    ],
  },
  {
    id: 'P-05', grupo: 'peatones', corto: 'Coche parado ante paso', titulo: 'Un vehículo parado ante el paso tapa al peatón', yo: 'A',
    cruce: { forma: 'cruz', carriles: { eo: 2, ns: 1 }, pasos: true, senal: CEDA_NS },
    norma: 'RGC arts. 65.1.a y 46.1.a y b; marca M-4.3 (y art. 87.1.b, pendiente de confirmar que se aplique)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: para a su altura', ok: true,
        actores: [A({ entra: ESTE, cEnt: 0 }, { dLin: 44, vel: { llega: 45 } }),
          { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, ruta: { entra: ESTE, cEnt: 1 }, dLin: 3.1, v0: 0, paraEn: [{ dLin: 3.1, hasta: 4 }] },
          P({ cruza: ESTE, lado: 'der' }, { dLin: 2.5 })],
        textos: { inicio: 'Avenida de dos carriles. En el de la derecha, una furgoneta está parada ante un paso de peatones. A llega por el izquierdo.', 'A:cedePeaton': 'Un vehículo parado ante un paso es un aviso: A da por hecho que alguien cruza y reduce.', 'A:para': 'Se detiene a la altura de la furgoneta. En efecto: cruzaba una persona, que la furgoneta tapaba.', 'A:entra': 'Con su carril libre, A sigue.', fin: 'Si hay un vehículo detenido ante un paso de peatones, no se le rebasa: se para a su altura hasta ver el paso entero.' } },
      { n: 'Mal: pasa de largo', ok: false,
        actores: [A({ entra: ESTE, cEnt: 0 }, { dLin: 72, vel: { llega: 45, cruza: 45 }, veA: 15 }),
          { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, ruta: { entra: ESTE, cEnt: 1 }, dLin: 3.1, v0: 0, paraEn: [{ dLin: 3.1, hasta: 4 }] },
          P({ cruza: ESTE, lado: 'der' }, { dLin: 2.5, mira: false, atento: false })],
        textos: { inicio: 'Avenida de dos carriles. En el de la derecha, una furgoneta está parada ante un paso de peatones. A llega por el izquierdo.', 'P:entra': 'Una persona cruza por delante de la furgoneta. Desde el carril de A no se la ve.', 'A:frenazo': 'A no ha reducido. Cuando la persona asoma, frena a fondo.', choque: 'Atropello. Es el más típico de las avenidas: el peatón sale de detrás del vehículo parado.', fin: 'Pasar junto a un vehículo detenido ante un paso de peatones es jugársela a que no cruza nadie.' } },
    ],
  },
  {
    id: 'P-06', grupo: 'peatones', corto: 'Niño que sale corriendo', titulo: 'Niños junto a la calzada: uno sale corriendo', yo: 'A',
    cruce: { forma: 'cruz', carriles: { eo: 2, ns: 1 }, flechas: false, senal: CEDA_NS },
    norma: 'RGC art. 46.1.a (y arts. 64.1 y 124.2)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: pasa despacio y puede parar', ok: true,
        actores: [A({ entra: ESTE, cEnt: 0 }, { dLin: 70, vel: { llega: 20, cruza: 20, sale: 30 }, veA: 12 }),
          { id: 'N', nombre: 'Niño', tipo: 'peaton', modelo: 'nino', color: ROJO, ruta: { cruza: ESTE, lado: 'der', a: 34, llega: 'frente', sigue: 'frente', antes: 3, despues: 4 }, dLin: 1.6, v0: 0, vel: { anda: 10 }, mira: false, atento: false, paraEn: [{ dLin: 1.6, hasta: 5.6 }] },
          { id: 'N2', nombre: 'Niña', tipo: 'peaton', modelo: 'nino', color: VERDE, ruta: { fijo: { brazo: ESTE, a: 36.2, b: 9.2 } } },
          aparcado('K1', 'turismo', GRIS, ESTE, 30.2, 'llega'), aparcado('K2', 'furgo', BLANCO, ESTE, 38.4, 'llega'), aparcado('K3', 'turismo', VERDE, ESTE, 22.5, 'llega'), aparcado('K4', 'turismo', NARANJA, ESTE, 31, 'sale')],
        textos: { inicio: 'Calle con coches aparcados. En la acera juegan unos niños. A los ve y pasa muy despacio.', 'N:entra': 'Uno de los niños sale corriendo entre dos coches, sin mirar. A iba tan despacio que le basta el freno de siempre.', 'N:sale': 'El niño ha cruzado y A ha seguido. Aquí el niño no tenía prioridad, pero eso da igual.', fin: 'Con niños cerca de la calzada hay que contar con que salgan: se pasa a una velocidad que permita parar en el sitio.' } },
      { n: 'Mal: pasa a la velocidad de la calle', ok: false,
        actores: [A({ entra: ESTE, cEnt: 0 }, { dLin: 76, vel: { llega: 40, cruza: 40, sale: 40 }, veA: 12 }),
          { id: 'N', nombre: 'Niño', tipo: 'peaton', modelo: 'nino', color: ROJO, ruta: { cruza: ESTE, lado: 'der', a: 34, llega: 'frente', sigue: 'frente', antes: 3, despues: 4 }, dLin: 1.6, v0: 0, vel: { anda: 10 }, mira: false, atento: false, paraEn: [{ dLin: 1.6, hasta: 0.9 }] },
          { id: 'N2', nombre: 'Niña', tipo: 'peaton', modelo: 'nino', color: VERDE, ruta: { fijo: { brazo: ESTE, a: 36.2, b: 9.2 } } },
          aparcado('K1', 'turismo', GRIS, ESTE, 30.2, 'llega'), aparcado('K2', 'furgo', BLANCO, ESTE, 38.4, 'llega'), aparcado('K3', 'turismo', VERDE, ESTE, 22.5, 'llega'), aparcado('K4', 'turismo', NARANJA, ESTE, 31, 'sale')],
        textos: { inicio: 'Calle con coches aparcados. En la acera juegan unos niños. A no afloja: «la calle es mía».', 'N:entra': 'Uno de los niños sale corriendo entre dos coches, sin mirar.', 'A:frenazo': 'A frena a fondo, pero a esa velocidad no le da.', choque: 'Atropello. A tenía prioridad, y aun así debía haber previsto que un niño podía salir.', fin: 'Tener prioridad no quita la obligación de moderar y hasta parar cuando se puede prever que alguien, sobre todo un niño, salga a la calzada.' } },
    ],
  },
  {
    id: 'P-07', grupo: 'peatones', corto: 'Paso de noche', titulo: 'De noche: el peatón se ve tarde', yo: 'A', ambiente: 'noche',
    cruce: { forma: 'cruz', carriles: 1, pasos: true, senal: CEDA_EO },
    norma: 'RGC arts. 45, 46.1.b y 65.1.a', fuente: 'Norma',
    variantes: [
      { n: 'Bien: va más despacio', ok: true,
        actores: [A({ entra: SUR }, { dLin: 60, vel: { llega: 30, cruza: 30 }, veA: 25 }), P({ cruza: SUR, lado: 'izq' }, { dLin: 4.5, modelo: 'adulto5' })],
        textos: { inicio: 'Es de noche. Una persona vestida de oscuro llega a un paso de peatones mal iluminado. A se acerca más despacio que de día.', 'P:entra': 'La persona empieza a cruzar. A todavía no la distingue.', 'A:cedePeaton': 'Cuando por fin la ve, a esa velocidad le sobra sitio para parar.', 'A:para': 'A se detiene antes del paso.', 'A:entra': 'Con el paso libre, sigue.', fin: 'De noche se ve mucho más tarde a quien va a pie: hay que ir a una velocidad que permita parar dentro de lo que alumbran los faros.' } },
      { n: 'Mal: va como de día', ok: false,
        actores: [A({ entra: SUR }, { dLin: 66, vel: { llega: 50, cruza: 50 }, veA: 25 }), P({ cruza: SUR, lado: 'izq' }, { dLin: 0.3, modelo: 'adulto5', atento: false })],
        textos: { inicio: 'Es de noche. Una persona vestida de oscuro cruza por un paso de peatones mal iluminado. A circula como si fuera de día y todavía no la distingue.', 'A:frenazo': 'Cuando la ve, ya la tiene muy cerca: frena a fondo.', 'A:para': 'Consigue parar por muy poco. Unos kilómetros por hora más y no lo cuenta.', fin: 'Si no puedes parar con normalidad dentro de lo que ves, vas demasiado deprisa, aunque no pases del límite.' } },
    ],
  },
  {
    id: 'P-08', grupo: 'peatones', corto: 'Persona mayor que tarda', titulo: 'Una persona mayor cruza despacio', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, pasos: true, senal: CEDA_EO },
    norma: 'RGC arts. 65.1.a y 121.1; marca M-4.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera sin meter prisa', ok: true,
        actores: [A({ entra: SUR }, { dLin: 54, hastaAcera: true }), B({ entra: SUR }, { dLin: 72 }),
          P({ cruza: SUR, lado: 'izq' }, { nombre: 'Señor mayor', modelo: 'mayor', dLin: 0.4, vel: { anda: 3 } })],
        textos: { inicio: 'Un señor mayor cruza por el paso de peatones, despacio. Empieza por el otro carril y viene hacia el de A.', 'A:cedePeaton': 'A lo ve en el paso y reduce, aunque todavía no esté en su carril.', 'A:para': 'Se detiene y espera lo que haga falta, sin acelerones ni avanzar poco a poco.', 'P:sale': 'El señor llega a la acera.', 'A:entra': 'Entonces sigue A.', fin: 'Quien cruza por su paso tiene prioridad en todo el paso, tarde lo que tarde. No se le pasa por delante ni se le mete prisa.' } },
      { n: 'Mal: pasa por delante', ok: false,
        actores: [A({ entra: SUR }, { dLin: 58, cedePie: 'nunca' }), B({ entra: SUR }, { dLin: 72 }),
          P({ cruza: SUR, lado: 'izq' }, { nombre: 'Señor mayor', modelo: 'mayor', dLin: 0.4, vel: { anda: 3 } })],
        textos: { inicio: 'Un señor mayor cruza por el paso de peatones, despacio. Empieza por el otro carril y viene hacia el de A.', 'P:frenazo': 'A no afloja: «va lento, me da tiempo». El señor lo ve venir y se queda clavado en mitad de la calle.', 'A:noCedePeaton': 'A le pasa por delante. B, que venía detrás, sí frena y espera.', fin: 'Pasar por delante de quien ya está cruzando por un paso de peatones es no respetar su prioridad, aunque no se le roce.' } },
    ],
  },
  {
    id: 'P-09', grupo: 'peatones', corto: 'Cruzar sin paso', titulo: 'Cruzar por mitad de la calle, sin paso de peatones', yo: 'A',
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: CEDA_EO },
    norma: 'RGC arts. 64.1, 124.2, 124.3 y 46.1.a', fuente: 'Norma',
    variantes: [
      { n: 'Bien: el peatón espera y A modera', ok: true,
        actores: [A({ entra: SUR, cEnt: 0 }, { dLin: 70, vel: { llega: 30, cruza: 30 }, veA: 12 }), P({ cruza: SUR, lado: 'der', a: 30, llega: 'frente', antes: 2.5 }, { dLin: 1.8 }),
          aparcado('K1', 'turismo', GRIS, SUR, 26.2, 'llega'), aparcado('K2', 'turismo', VERDE, SUR, 33.8, 'llega'), aparcado('K3', 'furgo', BLANCO, SUR, 40.6, 'llega'), aparcado('K4', 'turismo', ROJO, SUR, 22, 'sale')],
        textos: { inicio: 'Calle sin paso de peatones cerca. Una persona quiere cruzar entre dos coches aparcados. A se acerca.', 'P:para': 'La persona espera: fuera de un paso, la prioridad es del vehículo y solo se cruza si no se estorba a nadie.', 'P:entra': 'A ha pasado despacio y pendiente de ella, por si salía. Con la calle libre, cruza en línea recta y sin pararse.', fin: 'Fuera de los pasos, quien va a pie espera a no estorbar. Y el conductor, aun con prioridad, modera donde puede salir alguien.' } },
      { n: 'Mal: cruza sin mirar', ok: false,
        actores: [A({ entra: SUR, cEnt: 0 }, { dLin: 70, vel: { llega: 30, cruza: 30 }, veA: 12 }), P({ cruza: SUR, lado: 'der', a: 30, llega: 'frente', antes: 2.5 }, { dLin: 1.8, mira: false, atento: false, t0: 2.3 }),
          aparcado('K1', 'turismo', GRIS, SUR, 26.2, 'llega'), aparcado('K2', 'turismo', VERDE, SUR, 33.8, 'llega'), aparcado('K3', 'furgo', BLANCO, SUR, 40.6, 'llega'), aparcado('K4', 'turismo', ROJO, SUR, 22, 'sale')],
        textos: { inicio: 'Calle sin paso de peatones cerca. Una persona quiere cruzar entre dos coches aparcados. A se acerca.', 'P:entra': 'La persona sale entre los coches sin mirar, con A ya encima. A iba despacio y atento: frena a fondo.', 'A:para': 'Consigue parar a tiempo.', 'P:sale': 'La persona termina de cruzar. No ha pasado nada, por poco.', fin: 'El peatón no tenía prioridad y ha obligado a un frenazo. Se salva porque A iba despacio.' } },
      { n: 'Mal: «tengo prioridad»', ok: false,
        actores: [A({ entra: SUR, cEnt: 0 }, { dLin: 76, vel: { llega: 45, cruza: 45 }, veA: 12 }), P({ cruza: SUR, lado: 'der', a: 30, llega: 'frente', antes: 2.5 }, { dLin: 0.5, mira: false, atento: false }),
          aparcado('K1', 'turismo', GRIS, SUR, 26.2, 'llega'), aparcado('K2', 'turismo', VERDE, SUR, 33.8, 'llega'), aparcado('K3', 'furgo', BLANCO, SUR, 40.6, 'llega'), aparcado('K4', 'turismo', ROJO, SUR, 22, 'sale')],
        textos: { inicio: 'Calle sin paso de peatones cerca. Una persona sale a cruzar entre dos coches aparcados, sin mirar. A llega a la velocidad de la calle.', 'A:frenazo': 'A no contaba con ello. Frena a fondo, tarde.', choque: 'Atropello. El peatón cruzó mal, pero A iba demasiado deprisa para lo que podía ver.', fin: 'Tener prioridad no permite desentenderse: junto a coches aparcados puede salir alguien y hay que poder parar.' } },
    ],
  },
  {
    id: 'P-10', grupo: 'peatones', corto: 'Bici por el paso', titulo: 'Cruzar el paso de peatones con la bici: a pie o montado', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, pasos: true, senal: CEDA_EO },
    norma: 'LSV anexo I, punto 4; RGC arts. 122.2.a, 65.1.a y 64.2.a (la norma no trata el caso de forma expresa)', fuente: 'Norma e interpretación',
    variantes: [
      { n: 'Bien: se baja y cruza a pie', ok: true,
        actores: [A({ entra: SUR }, { dLin: 62 }), P({ cruza: SUR, lado: 'der' }, { nombre: 'Ciclista a pie', modelo: 'adulto3', dLin: 7.5 })],
        textos: { inicio: 'Una ciclista quiere cruzar por un paso de peatones. Se ha bajado y lleva la bici de la mano.', 'A:cedePeaton': 'A pie, con la bici de la mano, es un peatón: A reduce para dejarle pasar.', 'A:para': 'A se detiene antes del paso.', 'P:entra': 'La ciclista cruza andando, con la prioridad de cualquier peatón.', 'A:entra': 'Después sigue A.', fin: 'Quien empuja la bici a pie es peatón y tiene prioridad en el paso de peatones.' } },
      { n: 'Mal: entra montada y deprisa', ok: false,
        actores: [A({ entra: SUR }, { dLin: 62 }),
          { id: 'P', nombre: 'Ciclista', tipo: 'ciclista', color: NARANJA, ruta: { cruza: SUR, lado: 'der', llega: 'frente', sigue: 'frente', antes: 14, despues: 12 }, dLin: 12, t0: 2.4, vel: { anda: 17 }, mira: false, atento: false }],
        textos: { inicio: 'Una ciclista llega montada y deprisa a un paso de peatones, convencida de que tiene la preferencia de un peatón.', 'P:entra': 'Entra al paso sin frenar ni mirar. A esa velocidad, A no ha podido verla venir.', choque: 'A frena a fondo, pero no le da tiempo: golpe. Montada en la bici no es un peatón: el paso de peatones no le daba prioridad.', fin: 'Montado no tienes la prioridad del peatón. Para tenerla, bájate y cruza a pie, o usa un paso para ciclistas. (Deducido de las definiciones: pendiente de confirmar.)' } },
    ],
  },
];
