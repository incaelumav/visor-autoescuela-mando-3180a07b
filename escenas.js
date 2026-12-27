// escenas.js — todas las escenas, en una sola lista. Aquí están las 10 de glorieta (ver Autoescuela\SITUACIONES_glorietas.md);
// las de cruces están en escenas_cruces.js y se añaden al final. Cada escena lleva grupo (ver GRUPOS) y corto (nombre para los menús).
// Brazos: 0 este, 1 norte, 2 oeste, 3 sur. Carril del anillo: 0 interior, 1 exterior.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { ESCENAS_CRUCES, GRUPOS_CRUCES } from './escenas_cruces.js?v=f2082f04b9';
import { ESCENAS_PEATONES, GRUPOS_PEATONES } from './escenas_peatones.js?v=f2082f04b9';
import { ESCENAS_TRAMOS, GRUPOS_TRAMOS } from './escenas_tramos.js?v=f2082f04b9';
import { ESCENAS_CARRETERA2, GRUPOS_CARRETERA2 } from './escenas_carretera2.js?v=f2082f04b9';
import { ESCENAS_CHOQUES, GRUPOS_CHOQUES } from './escenas_choques.js?v=f2082f04b9';
import { ESCENAS_LENTOS, GRUPOS_LENTOS } from './escenas_lentos.js?v=f2082f04b9';
import { ESCENAS_FRENADA, GRUPOS_FRENADA } from './escenas_frenada.js?v=f2082f04b9';
import { ESCENAS_FISICA, GRUPOS_FISICA } from './escenas_fisica.js?v=f2082f04b9';
import { ESCENAS_ANIMALES, GRUPOS_ANIMALES } from './escenas_animales.js?v=f2082f04b9';
import { ESCENAS_VISIBILIDAD, GRUPOS_VISIBILIDAD } from './escenas_visibilidad.js?v=f2082f04b9';
import { ESCENAS_REMOLQUES, GRUPOS_REMOLQUES } from './escenas_remolques.js?v=f2082f04b9';
import { ESCENAS_ESTACIONAR, GRUPOS_ESTACIONAR } from './escenas_estacionar.js?v=f2082f04b9';
import { ESCENAS_CIUDAD2, GRUPOS_CIUDAD2 } from './escenas_ciudad2.js?v=f2082f04b9';
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const B = (ruta, x = {}) => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ruta, ...x });
const C = (ruta, x = {}) => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ruta, ...x });

// Los grupos, en el orden del catálogo (Autoescuela\GRUPOS_de_casos.md).
const ORDEN = ['cruces', 'senales', 'glorietas', 'estrechos', 'peatones', 'bicis', 'urgencias', 'animales', 'carriles', 'incorporaciones', 'adelantar', 'lentos', 'autovia', 'giros', 'estacionar', 'frenada', 'fisica', 'visibilidad', 'remolques', 'choques'];
const puesto = g => { const i = ORDEN.indexOf(g.id); return i < 0 ? 99 : i; };
export const GRUPOS = [...GRUPOS_CRUCES, { id: 'glorietas', nombre: 'Glorietas' }, ...GRUPOS_PEATONES, ...GRUPOS_TRAMOS, ...GRUPOS_CARRETERA2, ...GRUPOS_CIUDAD2, ...GRUPOS_CHOQUES, ...GRUPOS_ESTACIONAR, ...GRUPOS_LENTOS, ...GRUPOS_FRENADA, ...GRUPOS_FISICA, ...GRUPOS_ANIMALES, ...GRUPOS_VISIBILIDAD, ...GRUPOS_REMOLQUES].sort((a, b) => puesto(a) - puesto(b));

export const ESCENAS = [
  {
    id: 'G-01', grupo: 'glorietas', corto: 'Entrar en la glorieta', titulo: 'Entrar: el que está dentro pasa primero', glorieta: { carriles: 1 }, yo: 'A',
    norma: 'Señal R-1; RGC arts. 56.5 y 57.1.c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera', ok: true,
        actores: [A({ entra: 3, salidas: 2 }, { t0: 0.6 }), B({ entra: 2, salidas: 2 }, { s0: 30 })],
        textos: { inicio: 'A llega a la glorieta. B ya viene por dentro, por su izquierda.', 'A:cede': 'A se detiene en el ceda el paso: B está dentro y pasa primero.', 'A:entra': 'Pasado B, A entra y gira dejando el centro a su izquierda.', fin: 'Quien está dentro tiene preferencia sobre quien quiere entrar.' } },
      { n: 'Mal: se cuela', ok: false,
        actores: [A({ entra: 3, salidas: 2 }, { t0: 0.6, cede: false, atento: false }), B({ entra: 2, salidas: 2 }, { s0: 30 })],
        textos: { inicio: 'A llega a la glorieta. B ya viene por dentro, por su izquierda.', 'A:seCuela': 'A entra sin ceder el paso.', 'B:frenazo': 'B tiene que clavar los frenos.', choque: 'Golpe. A tenía que ceder: B estaba dentro.', fin: 'A tenía que haber esperado en el ceda el paso.' } },
    ],
  },
  {
    id: 'G-03', grupo: 'glorietas', corto: 'No vale «la derecha»', titulo: 'Aquí no vale «la derecha»', glorieta: { carriles: 1 }, yo: 'A',
    norma: 'Señal R-1; RGC arts. 56.5 y 57.1.c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: B espera', ok: true,
        actores: [A({ entra: 2, salidas: 2 }, { s0: 30 }), B({ entra: 3, salidas: 2 }, { t0: 0.6 })],
        textos: { inicio: 'A va por dentro de la glorieta. B llega por la entrada de su derecha.', 'B:cede': 'B le queda a la derecha, pero se detiene: en la glorieta manda estar dentro.', 'B:entra': 'B entra cuando A ha pasado.', fin: 'En las glorietas no se aplica la regla de la derecha.' } },
      { n: 'Mal: B entra «porque viene por la derecha»', ok: false,
        actores: [A({ entra: 2, salidas: 2 }, { s0: 30 }), B({ entra: 3, salidas: 2 }, { t0: 0.6, cede: false, atento: false })],
        textos: { inicio: 'A va por dentro de la glorieta. B llega por la entrada de su derecha.', 'B:seCuela': 'B entra creyendo que tiene preferencia por venir por la derecha.', 'A:frenazo': 'A, que iba bien, tiene que frenar a fondo.', choque: 'Golpe. B tenía que ceder.', fin: 'B tenía que haber cedido el paso.' } },
    ],
  },
  {
    id: 'G-05', grupo: 'glorietas', corto: 'Dentro por el interior', titulo: 'El de dentro va por el carril interior', glorieta: { carriles: 2 }, yo: 'A',
    norma: 'Señal R-1; RGC arts. 56.5 y 57.1.c', fuente: 'Norma e interpretación',
    variantes: [
      { n: 'Bien: espera, aunque B vaya por el interior', ok: true,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 2 }, { t0: 5.3 }), B({ entra: 1, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 206, a: 1 }] }, { s0: 14 })],
        textos: { inicio: 'B va por el carril interior. A quiere entrar al exterior.', 'A:cede': 'A espera: pasa primero quien ya está dentro, vaya por el carril que vaya.', 'B:cambia0': 'B pasa al carril exterior para salir. Lo encuentra libre.', 'A:entra': 'A entra detrás.', fin: 'Si A hubiera entrado, habría ocupado el carril que B necesitaba para salir.' } },
      { n: 'Mal: entra a la vez', ok: false,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 2 }, { t0: 5.3, ignoraInterior: true }), B({ entra: 1, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 198, a: 1 }] }, { s0: 14 })],
        textos: { inicio: 'B va por el carril interior. A quiere entrar al exterior.', 'A:entra': 'A entra «porque su carril va libre».', 'B:cedeCarril': 'B quiere pasar al exterior para salir y se lo encuentra ocupado por A.', 'B:frenazo': 'B tiene que frenar fuerte.', choque: 'Golpe de costado.', fin: 'A ha quitado el sitio a quien ya estaba dentro.' } },
    ],
  },
  {
    id: 'G-11', grupo: 'glorietas', corto: 'Vuelta por el exterior', titulo: 'Dar la vuelta por el carril exterior', glorieta: { carriles: 2 }, yo: 'A',
    norma: 'RGC art. 74.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: B se coloca detrás', ok: true,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { vel: { anillo: 27 } }), B({ entra: 3, cEnt: 0, anillo: 0, salidas: 2, cambios: [{ en: 92, a: 1, dur: 30 }] }, { vel: { anillo: 19 }, t0: 0.8 })],
        textos: { inicio: 'A va a dar la vuelta por el carril exterior. B, por el interior, quiere salir en la segunda salida.', 'B:cedeCarril': 'B quiere pasar al exterior, pero A va por él: B levanta el pie y le deja pasar.', 'B:cambia0': 'B se coloca detrás de A, en el exterior.', 'B:sale': 'B sale desde el carril exterior.', fin: 'A puede seguir por el exterior. El que cambia de carril es quien cede.' } },
      { n: 'Mal: B le corta', ok: false,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { vel: { anillo: 27 }, t0: 0.8 }), B({ entra: 3, cEnt: 0, anillo: 0, salidas: 2 }, { vel: { anillo: 22 }, atento: false })],
        textos: { inicio: 'A va a dar la vuelta por el carril exterior. B, por el interior, quiere salir en la segunda salida.', 'B:sale': 'B sale directamente desde el interior, cruzándose delante de A.', 'A:frenazo': 'A frena a fondo.', choque: 'Golpe. B tenía que ceder a A, que iba por su carril.', fin: 'B ha cambiado de carril sin ceder.' } },
    ],
  },
  {
    id: 'G-12', grupo: 'glorietas', corto: 'Tercera salida', titulo: 'A la tercera salida por el carril interior', glorieta: { carriles: 2 }, yo: 'A',
    norma: 'RGC arts. 74.2 y 77; criterio DGT', fuente: 'DGT',
    variantes: [
      { n: 'Bien: con el exterior libre', ok: true,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 188, a: 1 }] })],
        textos: { inicio: 'A va a la tercera salida. Entra por el carril izquierdo y usa el interior.', 'A:cambia0': 'Pasada la segunda salida, A pone el intermitente y pasa al exterior.', 'A:sale': 'A sale desde el carril exterior.', fin: 'El interior sirve para circular; para salir hay que estar antes en el exterior.' } },
      { n: 'Bien: con un coche en el exterior', ok: true,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 188, a: 1 }] }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: 0, vel: { anillo: 28 } })],
        textos: { inicio: 'A va a la tercera salida por el interior. B entra a la vez por el carril derecho y va por el exterior.', 'B:entra': 'B circula por el exterior, un poco por detrás de A: justo donde A peor lo ve.', 'A:cedeCarril': 'A quiere pasar al exterior: mira y ve a B. Cede.', 'A:cambia0': 'A se coloca detrás de B.', 'A:sale': 'A sale desde el exterior.', fin: 'Al pasar al exterior, cede quien se cambia.' } },
    ],
  },
  {
    id: 'G-14', grupo: 'glorietas', corto: 'Adelantar dentro', titulo: 'Adelantar dentro de la glorieta', glorieta: { carriles: 2 }, yo: 'A',
    norma: 'RGC arts. 87.1.c.1.º, 82 y 74.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: vuelve con hueco', ok: true, finCon: 'A',
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 200, a: 1 }] }, { vel: { anillo: 30 }, atento: false }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 4 }, { s0: 40, vel: { llega: 30, anillo: 13, sale: 30 } })],
        textos: { inicio: 'B va despacio por el carril exterior. A viene detrás, más rápido.', 'A:entra': 'A entra por el interior y adelanta a B por su izquierda. Está permitido.', 'A:cambia0': 'Con B ya lejos por detrás, A pasa al exterior.', 'A:sale': 'A sale.', fin: 'En una glorieta se puede adelantar. Como norma general, por la izquierda.' } },
      { n: 'Mal: vuelve demasiado pronto', ok: false,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 2, cambios: [{ en: 100, a: 1, cede: false, dur: 20 }] }, { vel: { anillo: 30 }, t0: 1.3 }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 4 }, { s0: 22, vel: { llega: 30, anillo: 18, sale: 30 } })],
        textos: { inicio: 'B va despacio por el carril exterior. A viene detrás, más rápido.', 'A:entra': 'A adelanta a B por el interior.', 'A:cambia0': 'A se echa al exterior pegado al morro de B para no perder su salida.', 'B:frenazo': 'B tiene que frenar a fondo.', choque: 'Golpe. A ha vuelto al exterior sin hueco.', fin: 'Si no hay hueco para volver al exterior, se sigue por el interior.' } },
    ],
  },
  {
    id: 'G-18', grupo: 'glorietas', corto: 'Salir avisando', titulo: 'Salir desde el exterior, avisando', glorieta: { carriles: 2 }, yo: 'A',
    norma: 'RGC arts. 74.1, 109 y 77', fuente: 'Norma',
    variantes: [
      { n: 'Bien: con intermitente', ok: true,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 2 }), C({ entra: 1, cEnt: 1, anillo: 1, salidas: 2 }, { t0: 4.6, hueco: 5 })],
        textos: { inicio: 'A va por el exterior y va a dejar la glorieta en la segunda salida. C llega por esa misma calle para entrar.', 'A:sale': 'A sale con el intermitente derecho puesto.', 'C:entra': 'C ha visto el intermitente y que A empezaba a salir: entra sin esperar más.', fin: 'El intermitente dice a los demás lo que vas a hacer.' } },
      { n: 'Mal: sin intermitente', ok: false,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 2, int: false }), C({ entra: 1, cEnt: 1, anillo: 1, salidas: 2 }, { t0: 4.6, hueco: 5 })],
        textos: { inicio: 'A va por el exterior y va a dejar la glorieta en la segunda salida. C llega por esa misma calle para entrar.', 'C:cede': 'C no sabe si A sale o sigue: tiene que parar.', 'A:sale': 'A sale sin haber avisado.', 'C:entra': 'C entra cuando A ya se ha ido.', fin: 'Sin intermitente, los demás tienen que adivinar.' } },
    ],
  },
  {
    id: 'G-19', grupo: 'glorietas', corto: 'La «cruzada»', titulo: 'La «cruzada»: salir desde el carril interior', glorieta: { carriles: 2 }, yo: 'A', dur: 75,
    norma: 'RGC art. 74.2; criterio DGT', fuente: 'Norma; DGT',
    variantes: [
      { n: 'Mal: sale desde el interior', ok: false,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 2 }, { atento: false, vel: { anillo: 22 } }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { vel: { anillo: 27 }, t0: 0.8 })],
        textos: { inicio: 'A va por el interior y B a su lado, por el exterior. La salida de A es la segunda.', 'A:sale': 'A sale directamente desde el interior, cruzando el carril de B.', 'B:frenazo': 'B frena a fondo.', choque: 'Golpe de costado. A tenía que ceder: se estaba cambiando de carril.', fin: 'Desde el interior no se sale directamente.' } },
      { n: 'Bien: otra vuelta', ok: true,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 6, cambios: [{ en: 262, a: 1 }] }, { vel: { anillo: 22 } }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { vel: { anillo: 27 }, t0: 0.8 })],
        textos: { inicio: 'A va por el interior y B a su lado, por el exterior. La salida de A es la segunda.', 'B:sale': 'A no ha podido pasar al exterior a tiempo: deja pasar su salida y sigue girando.', 'A:cambia0': 'Con el exterior libre, A pone el intermitente y se cambia.', 'A:sale': 'En la segunda vuelta, A sale desde el exterior.', fin: 'Si no llegas a tu salida, otra vuelta.' } },
    ],
  },
  {
    id: 'G-22', grupo: 'glorietas', corto: 'Salida perdida', titulo: 'No llegas a tu salida', glorieta: { carriles: 2 }, yo: 'A', dur: 80,
    norma: 'Criterio DGT; RGC art. 74.2', fuente: 'DGT',
    variantes: [
      { n: 'Bien: otra vuelta', ok: true,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 6, cambios: [{ en: 285, a: 1 }] }, { vel: { anillo: 23 } }),
          B({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: 4, vel: { anillo: 27 } }), C({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -6, vel: { anillo: 27 } }),
          { id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ruta: { entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, s0: -16, vel: { anillo: 27 } }],
        textos: { inicio: 'A va por el interior. El carril exterior va lleno: B, C y D.', 'B:sale': 'A no encuentra hueco antes de su salida. No se para ni fuerza: sigue girando.', 'A:cambia0': 'Cuando el exterior queda libre, A se cambia.', 'A:sale': 'A sale en la segunda vuelta.', fin: 'Dar otra vuelta cuesta quince segundos. Forzar la salida, un golpe.' } },
      { n: 'Mal: se para dentro', ok: false,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 2, cambios: [{ en: 100, a: 1, dur: 24 }] }, { vel: { anillo: 23 }, paraEn: [{ ang: 96, hasta: 16.5 }] }),
          B({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: 4, vel: { anillo: 27 } }), C({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -6, vel: { anillo: 27 } }),
          { id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ruta: { entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, s0: -16, vel: { anillo: 27 } },
          { id: 'E', nombre: 'E', tipo: 'turismo', color: GRIS, ruta: { entra: 3, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 200, a: 1 }] }, s0: -13 }],
        textos: { inicio: 'A va por el interior. El carril exterior va lleno: B, C y D. Detrás de A viene E.', 'A:cedeCarril': 'A quiere su salida y el exterior va lleno: frena en mitad de la glorieta.', 'A:para': 'A se queda parado dentro de la glorieta, esperando un hueco.', 'E:frenazo': 'E, que venía detrás, tiene que frenar a fondo.', choque: 'Alcance dentro de la glorieta.', fin: 'Pararse dentro de la glorieta crea el peligro que se quería evitar.' } },
    ],
  },
  {
    id: 'G-28', grupo: 'glorietas', corto: 'Camión articulado', titulo: 'Camión articulado: no ponerse a su lado', glorieta: { carriles: 2 }, yo: 'A', dur: 70,
    norma: 'Criterio DGT (prudencia); RGC art. 74.2', fuente: 'DGT; Prudencia',
    variantes: [
      { n: 'Bien: detrás del camión', ok: true,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -40 }),
          { id: 'K', nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: 3, cEnt: 1, anillo: 0.6, salidas: 3, cSal: 1 }, vel: { llega: 30, anillo: 15, sale: 28 } }],
        textos: { inicio: 'Un camión articulado entra en la glorieta. A viene detrás.', 'K:entra': 'El remolque no sigue a la cabina: corta la curva por dentro y barre el carril interior.', 'A:entra': 'A se queda detrás, sin meterse al lado.', 'K:sale': 'El camión sale. A recupera su ritmo.', fin: 'Al lado de un camión que gira no hay sitio, y además no te ve.' } },
      { n: 'Mal: se mete por el interior', ok: false,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 200, a: 1 }] }, { s0: -50, vel: { anillo: 24 }, atento: false }),
          { id: 'K', nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: 3, cEnt: 1, anillo: 0.6, salidas: 3, cSal: 1 }, vel: { llega: 30, anillo: 15, sale: 28 } }],
        textos: { inicio: 'Un camión articulado entra en la glorieta. A viene detrás y ve libre el carril interior.', 'A:entra': 'A se mete por el interior para adelantarlo.', choque: 'El remolque, que corta la curva por dentro, atrapa a A contra el centro de la glorieta.', fin: 'El camión también debe respetar a quien va por el otro carril, pero puede no verte. No te pongas donde barre el remolque.' } },
    ],
  },
];
ESCENAS.push(...ESCENAS_CRUCES, ...ESCENAS_PEATONES, ...ESCENAS_TRAMOS, ...ESCENAS_CARRETERA2, ...ESCENAS_CIUDAD2, ...ESCENAS_CHOQUES, ...ESCENAS_ESTACIONAR, ...ESCENAS_LENTOS, ...ESCENAS_FRENADA, ...ESCENAS_FISICA, ...ESCENAS_ANIMALES, ...ESCENAS_VISIBILIDAD, ...ESCENAS_REMOLQUES);
