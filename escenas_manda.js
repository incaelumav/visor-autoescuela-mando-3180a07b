// escenas_manda.js — «Quién manda»: diez escenas en las que dos señales dicen cosas distintas (QM-01 a QM-10) y la patrulla escolar (QM-11). Artículos 132 y 133 del Reglamento General de
// Circulación: primero el agente; después la señalización circunstancial y el balizamiento; el semáforo; la señal vertical, y al final las marcas del suelo.
// Entre dos señales del mismo tipo, la más restrictiva. La frase que sostiene cada escena, en normas.md (carpeta del ayudante).
// Sin repetir S-05, S-07, E-09, TE-01, TE-02, TE-14 ni TE-19. Lo que se pinta de más, en piezas_marcas.js. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, MORADO = 0x8a5fc7;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3, NOR = 'Norma';
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const otro = (id, color) => (ruta, x = {}) => ({ id, nombre: id, tipo: 'turismo', color, ruta, ...x });
const B = otro('B', ROJO), C = otro('C', VERDE), D = otro('D', NARANJA);
// en carretera (esc.via) los actores no llevan «ruta»
const Av = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x }), Bv = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x }), Cv = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });

const nino = (id, color, dLin, hasta, x = {}) => ({ id, nombre: id === 'N1' ? 'Niño' : 'Escolar', tipo: 'peaton', modelo: 'nino', color, ruta: { cruza: SUR, lado: 'der', llega: 'fuera', antes: 6, despues: 14 }, dLin, v0: 0, vel: { anda: 4.4 }, paraEn: [{ dLin, hasta }], ...x });

export const GRUPOS_MANDA = [{ id: 'manda', nombre: 'Quién manda' }];
export const ESCENAS_MANDA = [
  {
    id: 'QM-01', grupo: 'manda', corto: 'Apagado con stop', titulo: 'Semáforo apagado y un stop al lado: manda el stop', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: ['', 'stop', '', 'stop'], semaforo: { modo: 'apagado' } },
    norma: 'RGC arts. 133.1, 132.1 y 56.5; señal R-2', fuente: NOR,
    variantes: [
      { n: 'Bien: hace el stop', ok: true,
        actores: [A({ entra: SUR }, { dLin: 40 }), B({ entra: OESTE }, { dLin: 78 })],
        textos: { inicio: 'El semáforo está apagado. Al lado hay una señal de stop. Por la izquierda llega B.', 'A:stop': 'Un semáforo apagado no dice nada. Manda la señal que queda: A se detiene del todo.', 'B:sale': 'B no tiene stop y pasa primero, aunque venga por la izquierda.', 'A:entra': 'Ahora pasa A.', fin: 'Si el semáforo no funciona, se obedecen las señales verticales. Aquí, el stop.' } },
      { n: 'Mal: «está apagado, no manda nadie»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 44, stop: false, cede: false, atento: false, modera: false }), B({ entra: OESTE }, { dLin: 40, reac: 1.1 })],
        textos: { inicio: 'El semáforo está apagado. Al lado hay una señal de stop. Por la izquierda llega B.', 'A:seCuela': 'A ve el semáforo apagado y sigue. No mira la señal.', choque: 'Golpe. A tenía un stop.', fin: 'El stop vale siempre que el semáforo no funcione. Para eso está puesto ahí.' } },
    ],
  },
  {
    id: 'QM-02', grupo: 'manda', corto: 'Apagado y sin señales', titulo: 'Semáforo apagado y ninguna señal: vuelve la regla de la derecha', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, semaforo: { modo: 'apagado' } },
    norma: 'RGC arts. 133.1 y 57.1', fuente: NOR,
    variantes: [
      { n: 'Bien: cede a su derecha', ok: true,
        actores: [A({ entra: SUR }, { dLin: 42 }), B({ entra: ESTE }, { dLin: 44, modera: false }), C({ entra: OESTE }, { dLin: 50 })],
        textos: { inicio: 'Todos los semáforos están apagados y no hay señales ni ceda pintado. Llegan B por la derecha y C por la izquierda.', 'A:cede': 'A trata el cruce como uno sin señales: cede a B, que viene por su derecha.', 'A:entra': 'Pasa B y después A. C espera: para él, quien viene por la derecha es A.', fin: 'Sin semáforo, sin agente y sin señales, pasa primero quien viene por la derecha.' } },
      { n: 'Mal: «yo voy por la calle principal»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 44, cede: false, atento: false, modera: false }), B({ entra: ESTE }, { dLin: 43, modera: false })],
        textos: { inicio: 'Todos los semáforos están apagados y no hay señales ni ceda pintado. B llega por la derecha.', 'A:seCuela': 'A suele pasar por aquí en verde y no afloja.', choque: 'Golpe. B venía por su derecha.', fin: 'Cuando el semáforo se apaga, la costumbre no da preferencia.' } },
    ],
  },
  {
    id: 'QM-03', grupo: 'manda', corto: 'Agente: pase en rojo', titulo: 'Semáforo en rojo, pero el agente te da paso', yo: 'A', dur: 20,
    cruce: { forma: 'cruz', carriles: 1, semaforo: { ciclo: [{ dur: 40, verde: [ESTE, OESTE] }, { dur: 20, verde: [NORTE, SUR] }], t0: 5 }, agente: { x: 0, y: 0, fases: [{ t: 0, gesto: 'brazos', eje: 'EO' }, { t: 8.5, gesto: 'brazos', eje: 'NS' }] } },
    norma: 'RGC arts. 133.1.a, 141 y 143; anexo I, 1.1', fuente: NOR,
    variantes: [
      { n: 'Bien: pasa, aunque esté en rojo', ok: true,
        actores: [A({ entra: SUR }, { dLin: 32, avisos: [{ t: 9.2, suceso: 'mira' }] }), B({ entra: OESTE }, { dLin: 34 }), C({ entra: ESTE }, { dLin: 88 })],
        textos: { inicio: 'A tiene el semáforo en rojo y, en el centro, un agente con los brazos extendidos que le corta el paso.', 'A:para': 'A espera ante la línea.', 'A:mira': 'El agente se gira. Ahora sus brazos cortan la otra calle y A queda de costado: puede pasar.', 'A:entra': 'A pasa con el semáforo en rojo. C, que lo tiene en verde, se detiene.', fin: 'La señal del agente va por delante del semáforo, tanto para parar como para pasar.' } },
      { n: 'Mal: «sigue en rojo, no me muevo»', ok: false, espera: 'D:cola',
        actores: [A({ entra: SUR }, { dLin: 32, paraEn: [{ dLin: 2.6, hasta: 30 }], avisos: [{ t: 9.2, suceso: 'mira' }, { t: 12.2, suceso: 'duda' }] }), B({ entra: OESTE }, { dLin: 34 }), C({ entra: ESTE }, { dLin: 88 }), D({ entra: SUR }, { dLin: 92, avisos: [{ t: 16, suceso: 'cola' }] })],
        textos: { inicio: 'A tiene el semáforo en rojo y, en el centro, un agente con los brazos extendidos que le corta el paso.', 'A:mira': 'El agente se gira y corta la otra calle: es el turno de A.', 'A:duda': 'A solo mira el semáforo, que sigue en rojo, y no arranca.', 'D:cola': 'Detrás se forma cola y la otra calle también está parada: el cruce se bloquea.', fin: 'Con un agente regulando, se le mira a él. Si te da paso, hay que avanzar.' } },
    ],
  },
  {
    id: 'QM-04', grupo: 'manda', corto: 'Verde con stop', titulo: 'Semáforo en verde y un stop al lado: el verde manda', yo: 'A', dur: 13,
    cruce: { forma: 'cruz', carriles: 1, senal: ['', 'stop', '', 'stop'], semaforo: { ciclo: [{ dur: 40, verde: [NORTE, SUR] }, { dur: 20, verde: [ESTE, OESTE] }], t0: 4 } },
    norma: 'RGC arts. 133.1 y 133.2; anexo I, 4.2.e; señal R-2', fuente: NOR,
    variantes: [
      { n: 'Bien: pasa sin pararse', ok: true,
        actores: [A({ entra: SUR }, { dLin: 48 }), C({ entra: SUR }, { dLin: 62 }), B({ entra: OESTE }, { dLin: 40 })],
        textos: { inicio: 'Semáforo en verde y, en el mismo sitio, una señal de stop. B espera en la otra calle con su semáforo en rojo.', 'A:entra': 'El semáforo funciona, así que manda él: A pasa sin detenerse, atento.', 'C:entra': 'C, detrás, hace lo mismo.', fin: 'El stop queda para cuando el semáforo esté apagado o en ámbar intermitente.' } },
      { n: 'Mal: frena en el stop con verde', ok: false, espera: 'C:frenazo',
        actores: [A({ entra: SUR }, { dLin: 48, paraEn: [{ dLin: 2.6, desde: 4.7, hasta: 9 }], avisos: [{ t: 4.7, suceso: 've' }] }), C({ entra: SUR }, { dLin: 58.5, reac: 0.9 }), B({ entra: OESTE }, { dLin: 40 })],
        textos: { inicio: 'Semáforo en verde y, en el mismo sitio, una señal de stop. C viene detrás de A.', 'A:ve': 'A ve el stop y frena de golpe, con el semáforo en verde.', 'C:frenazo': 'C no se lo esperaba y tiene que frenar a fondo.', fin: 'Pararse sin motivo donde el semáforo da paso puede acabar en un golpe por detrás.' } },
    ],
  },
  {
    id: 'QM-05', grupo: 'manda', corto: 'Obra contra señal fija', titulo: 'Tienes prioridad por la señal fija, pero el semáforo de obra está en rojo', yo: 'A', dur: 28,
    via: { clase: 'convencional', vmax: 60, vista: 110, encuadre: 48, obra: { u0: -15, u1: 25, lado: 1, trans: 14, semaforo: { fases: [[10, '-'], [4, '0'], [14, '+'], [4, '0']] } }, senales: [{ tipo: 'R-6', u: -62, s: 1 }, { tipo: 'R-5', u: 74, s: -1 }] },
    norma: 'RGC arts. 133.1.b, 142.1 y 60.5; anexo I, 4.2.a; señal R-6', fuente: NOR,
    variantes: [
      { n: 'Bien: espera el verde', ok: true,
        actores: [Av({ u: -120, vel: 55, plan: [{ cuando: { u: -31 }, haz: 'vel', v: 26 }, { cuando: { u: 40 }, haz: 'vel', v: 50 }] }), Cv({ sentido: -1, u: 106, vel: 50 })],
        textos: { inicio: 'La señal azul da a A prioridad en este tramo estrecho. Pero ahora hay obras y un semáforo provisional.', 'A:cede': 'El semáforo está en rojo: A se detiene, aunque la señal fija le dé prioridad.', 'C:sale': 'C pasa con su semáforo en verde.', 'A:entra': 'Verde para A. Ahora sí.', fin: 'Lo que ponen las obras cambia lo de siempre mientras duren. Cuando se retiren, vuelve a valer la señal fija.' } },
      { n: 'Mal: «la prioridad es mía»', ok: false, espera: 'A:saltaRojo', dur: 15,
        actores: [Av({ u: -120, vel: 55, semaforo: false, cede: false, plan: [{ cuando: { u: -52 }, haz: 'vel', v: 36 }] }), Cv({ sentido: -1, u: 106, vel: 50 })],
        textos: { inicio: 'La señal azul da a A prioridad en este tramo estrecho. Pero ahora hay obras y un semáforo provisional.', 'A:saltaRojo': 'A se fía de la señal fija y pasa en rojo.', 'C:deFrente': 'C venía con su semáforo en verde. Los dos se encuentran en el único carril.', choque: 'Choque frontal dentro de la obra.', fin: 'La señal fija de prioridad no vale contra el semáforo de obra.' } },
    ],
  },
  {
    id: 'QM-06', grupo: 'manda', corto: 'Límite de obra', titulo: 'La señal fija dice 90 y la de obra, 50: manda la de obra', yo: 'A', dur: 30,
    via: { clase: 'convencional', vmax: 90, vista: 210, encuadre: 62, linea: [[-90, 'discontinua'], [90, 'continua'], [9999, 'discontinua']], senalVmax: false, senalAdelantar: false, senales: [{ tipo: 'R-301', texto: '90', u: -88, s: 1 }] },
    norma: 'RGC arts. 133.1.b, 142.1 y 149', fuente: NOR,
    vial: [{ que: 'senal', u: -170, tipos: ['P-18'], obra: true }, { que: 'senal', u: -128, tipos: ['R-301:50'], obra: true }, { que: 'conos', pts: [[-66, 4.6], [-40, 3.5], [48, 3.5], [60, 4.6]], cada: 6 }, { que: 'senal', u: 76, tipos: ['R-501:50'], obra: true }],
    pintadas: [{ que: 'persona', en: [6, 5.6], mira: 60, chaleco: true, modelo: 'adulto3' }, { que: 'persona', en: [-9, 5.9], mira: -80, chaleco: true, modelo: 'adulto4' }],
    variantes: [
      { n: 'Bien: a 50 hasta que acaba', ok: true, cola: 4,
        actores: [Av({ u: -205, v: 88, vel: 88, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 49, suceso: 'obra' }, marca({ u: -86 }, 'fija'), { cuando: { u: 72 }, haz: 'vel', v: 85, suceso: 'finObra' }] }), { id: 'K', nombre: 'Conservación', tipo: 'conservacion', color: 0xe8a20c, u: 24, der: 5.4, parado: true, luz: 'emerg' }],
        textos: { inicio: 'Carretera de 90. Las señales amarillas avisan de obras y ponen 50.', 'A:obra': 'A levanta el pie y baja a 50 antes de llegar.', 'A:fija': 'Aquí sigue estando la señal fija de 90. Ahora no cuenta: manda la de obra.', 'A:finObra': 'Fin de la limitación de obra: vuelve a valer el 90.', fin: 'La señal de obra gana a la fija mientras dura la obra. Al acabar, todo vuelve a lo de siempre.' } },
      { n: 'Mal: hace caso al 90', ok: false, espera: 'A:ignora', cola: 3, dur: 16,
        actores: [Av({ u: -205, v: 88, vel: 88, plan: [marca({ t: 1.6 }, 'ignora'), marca({ u: -84 }, 'fija'), marca({ u: 0 }, 'pasa')] }), { id: 'K', nombre: 'Conservación', tipo: 'conservacion', color: 0xe8a20c, u: 24, der: 5.4, parado: true, luz: 'emerg' }],
        textos: { inicio: 'Carretera de 90. Las señales amarillas avisan de obras y ponen 50.', 'A:ignora': 'A ve el 50 y no levanta el pie.', 'A:fija': '«Aquí pone 90», piensa al ver la señal fija.', 'A:pasa': 'Pasa casi a 90 a dos metros de quienes trabajan.', fin: 'La señal fija no estaba tapada, pero no mandaba. Iba casi 40 por encima del límite de la obra.' } },
    ],
  },
  {
    id: 'QM-07', grupo: 'manda', corto: 'Dos límites juntos', titulo: 'Dos límites en el mismo poste, 50 y 30: vale el más bajo', yo: 'A', dur: 20,
    via: { clase: 'convencional', vmax: 70, vista: 140, encuadre: 46, senalVmax: false, senalAdelantar: false, linea: [[9999, 'continua']] },
    norma: 'RGC art. 133.2', fuente: NOR, placas: [{ u: -20, s: 1, tipos: ['R-301:50', 'R-301:30'] }],
    variantes: [
      { n: 'Bien: baja a 30', ok: true, cola: 3,
        actores: [Av({ u: -128, v: 66, vel: 66, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 29, suceso: 'lee' }, marca({ u: -18 }, 'baja')] }), Bv({ sentido: -1, u: 70, vel: 29 })],
        textos: { inicio: 'Entrada a un tramo lento. En el mismo poste hay dos límites distintos: 50 y 30.', 'A:lee': 'A lee las dos señales y levanta el pie.', 'A:baja': 'Dos señales del mismo tipo que se contradicen: vale la más restrictiva. A pasa a 30.', fin: 'Entre dos señales iguales que no coinciden, se cumple la más exigente.' } },
      { n: 'Mal: se queda con el 50', ok: false, espera: 'A:sigue50', cola: 3,
        actores: [Av({ u: -128, v: 66, vel: 66, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 49, suceso: 'elige' }, marca({ u: 4 }, 'sigue50')] }), Bv({ sentido: -1, u: 90, vel: 29 })],
        textos: { inicio: 'Entrada a un tramo lento. En el mismo poste hay dos límites distintos: 50 y 30.', 'A:elige': 'A ve los dos y se queda con el que más le gusta.', 'A:sigue50': 'Sigue a casi 50 por donde hay que ir a 30.', fin: 'No se elige. Si dos límites se contradicen, manda el más bajo.' } },
    ],
  },
  {
    id: 'QM-08', grupo: 'manda', corto: 'Flecha y señal vertical', titulo: 'La flecha del suelo deja girar a la izquierda; la señal vertical lo prohíbe', yo: 'A',
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, senal: ['ceda', '', 'ceda', ''], flechas: false }, senales: [{ tipo: 'R-303', q: SUR, d: 3 }, { tipo: 'R-303', q: SUR, d: 32 }],
    norma: 'RGC arts. 133.1.d y e, 133.2 y 147; señal R-303', fuente: NOR,
    pintadas: [...[13, 34].flatMap(a => [{ que: 'flecha', en: [a, 1.75], mov: ['recto', 'izq'] }, { que: 'flecha', en: [a, 5.25], mov: ['recto', 'der'] }]), { que: 'flecha', brazo: NORTE, en: [13, 1.75], mov: ['recto', 'izq'] }, { que: 'flecha', brazo: NORTE, en: [13, 5.25], mov: ['recto', 'der'] }],
    variantes: [
      { n: 'Bien: sigue recto', ok: true,
        actores: [A({ entra: SUR, cEnt: 0 }, { dLin: 58, avisos: [{ t: 2.2, suceso: 'mira' }] }), C({ entra: SUR, cEnt: 0 }, { dLin: 78 }), B({ entra: NORTE, cEnt: 0 }, { dLin: 70 })],
        textos: { inicio: 'A quiere ir a la izquierda. La flecha de su carril lo permite, pero hay una señal de giro a la izquierda prohibido.', 'A:mira': 'Las dos se contradicen. La señal vertical va por delante de la marca del suelo.', 'A:entra': 'A sigue recto y buscará otra calle.', fin: 'Las marcas del suelo son las últimas de la lista: cualquier señal vertical les gana.' } },
      { n: 'Mal: «la flecha me deja»', ok: false, espera: 'A:gira',
        actores: [A({ entra: SUR, cEnt: 0, gira: 'izq' }, { dLin: 58 }), C({ entra: SUR, cEnt: 0 }, { dLin: 80, avisos: [{ t: 6.6, suceso: 'espera' }] }), B({ entra: NORTE, cEnt: 0 }, { dLin: 66 }), D({ entra: NORTE, cEnt: 0 }, { dLin: 84 })],
        textos: { inicio: 'A quiere ir a la izquierda. La flecha de su carril lo permite, pero hay una señal de giro a la izquierda prohibido.', 'A:cedeCentro': 'A se queda en medio, esperando para girar donde no se puede.', 'C:espera': 'C, detrás, se encuentra el carril cortado.', 'A:gira': 'A gira contra la señal vertical.', fin: 'La flecha no quita la prohibición. Había que seguir recto.' } },
    ],
  },
  {
    id: 'QM-09', grupo: 'manda', corto: 'Stop con ceda pintado', titulo: 'Señal de stop y, en el suelo, marca de ceda el paso: manda el stop', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: ['', 'stop', '', 'stop'], pintado: ['', 'ceda', '', 'ceda'] },
    norma: 'RGC arts. 133.1.d y e, 133.2 y 56.5; señal R-2', fuente: NOR,
    variantes: [
      { n: 'Bien: se detiene del todo', ok: true,
        actores: [A({ entra: SUR }, { dLin: 40, avisos: [{ t: 1.6, suceso: 've' }] }), B({ entra: OESTE }, { dLin: 82 })],
        textos: { inicio: 'La señal es un stop. En el suelo queda pintada una marca antigua de ceda el paso.', 'A:ve': 'No dicen lo mismo. Vale la señal vertical.', 'A:stop': 'A se detiene por completo antes de la línea.', 'B:sale': 'Deja pasar a B.', 'A:entra': 'Y después pasa.', fin: 'Con la señal de stop hay que pararse siempre, ponga lo que ponga el suelo.' } },
      { n: 'Mal: lo hace como si fuera ceda', ok: false, espera: 'A:saltaStop',
        actores: [A({ entra: SUR }, { dLin: 40, stop: false, cede: false, reac: 0.5, avisos: [{ t: 3.8, suceso: 'mira' }] }), B({ entra: OESTE }, { dLin: 48.5, reac: 1 })],
        textos: { inicio: 'La señal es un stop. En el suelo queda pintada una marca antigua de ceda el paso.', 'A:mira': 'A mira el suelo, le parece que no viene nadie y no llega a parar.', 'B:frenazo': 'B estaba más cerca de lo que creía y tiene que frenar.', fin: 'Rodando se mira peor. El stop obliga a pararse para poder mirar bien.' } },
    ],
  },
  {
    id: 'QM-10', grupo: 'manda', corto: 'Cada carril, su luz', titulo: 'Vas a girar a la izquierda: mira tu semáforo, no el de al lado', yo: 'A', dur: 21,
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, semaforo: { sinPoste: [SUR], ciclo: [{ dur: 13, verde: [NORTE, SUR], sigue: [SUR] }, { dur: 13, verde: [SUR] }, { dur: 14, verde: [ESTE, OESTE] }] } },
    norma: 'RGC art. 132.3; anexo I, 4.2.a, f y g', fuente: NOR,
    pintadas: [...[13, 34].flatMap(a => [{ que: 'flecha', en: [a, 1.75], mov: ['izq'] }, { que: 'flecha', en: [a, 5.25], mov: ['recto', 'der'] }]), { que: 'linea', pts: [[9.5, 3.5], [42, 3.5]], ancho: 0.15 },
      { que: 'semaforo', poste: [-9.4, 8.3], cabezas: [{ b: 1.75, lente: 'izq', luz: [[0, 'rojo'], [13, 'verde'], [21, 'ambar'], [24, 'rojo']] }, { b: 5.25, lente: 'todo', luz: [[0, 'verde'], [21, 'ambar'], [24, 'rojo']] }] }],
    variantes: [
      { n: 'Bien: espera su flecha', ok: true,
        actores: [A({ entra: SUR, cEnt: 0, gira: 'izq' }, { dLin: 44, paraEn: [{ dLin: 2.6, hasta: 13.6 }], avisos: [{ t: 13, suceso: 'verde' }] }), C({ entra: SUR, cEnt: 1 }, { dLin: 56 }), B({ entra: NORTE, cEnt: 0 }, { dLin: 78 })],
        textos: { inicio: 'Frente a cada carril hay un semáforo. El de A, con flecha a la izquierda, está en rojo. El de la derecha, en verde.', 'C:entra': 'C sigue recto con su luz verde. Y de frente viene B.', 'A:para': 'A se detiene: el rojo con flecha es para quien gira a la izquierda.', 'A:verde': 'Verde para A. Los de frente ya están parados.', 'A:gira': 'Ahora gira.', fin: 'Cada carril obedece la luz que tiene enfrente. La flecha dice a qué dirección se refiere.' } },
      { n: 'Mal: arranca con el verde de al lado', ok: false,
        actores: [A({ entra: SUR, cEnt: 0, gira: 'izq' }, { dLin: 44, cede: false, atento: false, avisos: [{ t: 2, suceso: 'confunde' }] }), C({ entra: SUR, cEnt: 1 }, { dLin: 56 }), B({ entra: NORTE, cEnt: 0 }, { dLin: 54 })],
        textos: { inicio: 'Frente a cada carril hay un semáforo. El de A, con flecha a la izquierda, está en rojo. El de la derecha, en verde.', 'A:confunde': 'A ve luz verde y no se fija en que es la del otro carril.', choque: 'Golpe. B venía de frente con su semáforo en verde.', fin: 'La luz verde era para seguir recto. Para girar a la izquierda tenía la suya, y estaba en rojo.' } },
    ],
  },
  {
    id: 'QM-11', grupo: 'manda', corto: 'Patrulla escolar', titulo: 'Una patrulla escolar te pide que pares a la salida del colegio', yo: 'A', dur: 28,
    cruce: { forma: 'cruz', carriles: 1, pasos: true, senal: ['ceda', '', 'ceda', ''] },
    norma: 'RGC arts. 141.4, 46.1.a y 65.1.a; señales P-21a y S-13', fuente: NOR,
    pintadas: [{ que: 'operario', brazo: SUR, en: [14.6, 4.5], mira: 0, cara: [[0, 'stop'], [21.9, 'paso']] }],
    variantes: [
      { n: 'Bien: se para y espera a todos', ok: true,
        actores: [A({ entra: SUR }, { dLin: 58, hastaAcera: true, paraEn: [{ dLin: 2.6, hasta: 22.2 }] }), nino('N1', ROJO, 1.4, 9.8), nino('N2', NARANJA, 2.8, 10.4), nino('N3', MORADO, 4.2, 11)],
        textos: { inicio: 'Salida del colegio. Junto al paso, una persona de la patrulla escolar levanta una paleta para que se detenga.', 'A:cedePeaton': 'A la ve de lejos y levanta el pie.', 'A:para': 'Se detiene antes del paso.', 'N1:entra': 'Los niños cruzan juntos.', 'A:entra': 'Cuando ha salido el último, A sigue.', fin: 'La patrulla escolar no es un agente: te invita a parar. Pero los niños van a cruzar por su paso y van primero, así que te paras y esperas a que crucen todos.' } },
      { n: 'Mal: «no es policía, yo paso»', ok: false, espera: 'A:frenazo', dur: 12,
        actores: [A({ entra: SUR }, { dLin: 58, cedePie: false, reac: 0.9, avisos: [{ t: 2.4, suceso: 'pasa' }] }), nino('N1', ROJO, 1.4, 3, { mira: false, atento: false }), nino('N2', NARANJA, 2.8, 8.2), nino('N3', MORADO, 4.2, 9)],
        textos: { inicio: 'Salida del colegio. Junto al paso, una persona de la patrulla escolar levanta una paleta para que se detenga.', 'A:pasa': 'A piensa que solo un policía puede pararle y no afloja.', 'N1:entra': 'El primer niño se fía de la paleta y baja a la calzada.', 'A:frenazo': 'A tiene que frenar a fondo.', fin: 'No lo ha tocado por poco. Los niños cruzan porque la patrulla se lo dice: hay que parar.' } },
    ],
  },
];
