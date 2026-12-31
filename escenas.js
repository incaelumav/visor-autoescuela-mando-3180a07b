// escenas.js — todas las escenas, en una sola lista. Aquí están las 10 de glorieta (ver Autoescuela\SITUACIONES_glorietas.md);
// las de cruces están en escenas_cruces.js y se añaden al final. Cada escena lleva grupo (ver GRUPOS) y corto (nombre para los menús).
// Brazos: 0 este, 1 norte, 2 oeste, 3 sur. Carril del anillo: 0 interior, 1 exterior.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { ESCENAS_CRUCES, GRUPOS_CRUCES } from './escenas_cruces.js?v=5b26c4c451';
import { ESCENAS_PEATONES, GRUPOS_PEATONES } from './escenas_peatones.js?v=5b26c4c451';
import { ESCENAS_TRAMOS, GRUPOS_TRAMOS } from './escenas_tramos.js?v=5b26c4c451';
import { ESCENAS_CARRETERA2, GRUPOS_CARRETERA2 } from './escenas_carretera2.js?v=5b26c4c451';
import { ESCENAS_CHOQUES, GRUPOS_CHOQUES } from './escenas_choques.js?v=5b26c4c451';
import { ESCENAS_LENTOS, GRUPOS_LENTOS } from './escenas_lentos.js?v=5b26c4c451';
import { ESCENAS_FRENADA, GRUPOS_FRENADA } from './escenas_frenada.js?v=5b26c4c451';
import { ESCENAS_FISICA, GRUPOS_FISICA } from './escenas_fisica.js?v=5b26c4c451';
import { ESCENAS_ANIMALES, GRUPOS_ANIMALES } from './escenas_animales.js?v=5b26c4c451';
import { ESCENAS_VISIBILIDAD, GRUPOS_VISIBILIDAD } from './escenas_visibilidad.js?v=5b26c4c451';
import { ESCENAS_REMOLQUES, GRUPOS_REMOLQUES } from './escenas_remolques.js?v=5b26c4c451';
import { ESCENAS_ESTACIONAR, GRUPOS_ESTACIONAR } from './escenas_estacionar.js?v=5b26c4c451';
import { ESCENAS_CIUDAD2, GRUPOS_CIUDAD2 } from './escenas_ciudad2.js?v=5b26c4c451';
import { ESCENAS_TEMARIO, GRUPOS_TEMARIO } from './escenas_temario.js?v=5b26c4c451';
import { ESCENAS_DOSRUEDAS, GRUPOS_DOSRUEDAS } from './escenas_dosruedas.js?v=5b26c4c451';
import { ponSenales } from './senales_calle.js?v=5b26c4c451';
import { ESCENAS_AUTOPISTA, GRUPOS_AUTOPISTA } from './escenas_autopista.js?v=5b26c4c451';
import { ESCENAS_NIEVE, GRUPOS_NIEVE } from './escenas_nieve.js?v=5b26c4c451';
import { ESCENAS_CARRILES_ESPECIALES, GRUPOS_CARRILES_ESPECIALES } from './escenas_carriles_especiales.js?v=5b26c4c451';
import { ESCENAS_DERRAPES, GRUPOS_DERRAPES } from './escenas_derrapes.js?v=5b26c4c451';
import { ESCENAS_PILAR, GRUPOS_PILAR } from './escenas_pilar.js?v=5b26c4c451';
import { ESCENAS_SORPRESAS, GRUPOS_SORPRESAS } from './escenas_sorpresas.js?v=5b26c4c451';
import { ESCENAS_MANDA, GRUPOS_MANDA } from './escenas_manda.js?v=5b26c4c451';
import { ESCENAS_MARCAS, GRUPOS_MARCAS } from './escenas_marcas.js?v=5b26c4c451';
import { ESCENAS_SINSENALES, GRUPOS_SINSENALES } from './escenas_sinsenales.js?v=5b26c4c451';
import { ESCENAS_CARRETERA_REAL, GRUPOS_CARRETERA_REAL } from './escenas_carretera_real.js?v=5b26c4c451';
import { ESCENAS_CIUDAD_REAL, GRUPOS_CIUDAD_REAL } from './escenas_ciudad_real.js?v=5b26c4c451';
import { ESCENAS_NOCHE, GRUPOS_NOCHE } from './escenas_noche.js?v=5b26c4c451';
import { ESCENAS_MALESTADO, GRUPOS_MALESTADO } from './escenas_malestado.js?v=5b26c4c451';
import { ESCENAS_AVERIAS, GRUPOS_AVERIAS } from './escenas_averias.js?v=5b26c4c451';
import { ESCENAS_TRACCION, GRUPOS_TRACCION } from './escenas_traccion.js?v=5b26c4c451';
import { ESCENAS_FRENADAS, GRUPOS_FRENADAS } from './escenas_frenadas.js?v=5b26c4c451';
import { ESCENAS_DESPUES, GRUPOS_DESPUES } from './escenas_despues.js?v=5b26c4c451';
import { ESCENAS_CRISTAL, GRUPOS_CRISTAL } from './escenas_cristal.js?v=5b26c4c451';
import { ESCENAS_SOLBAJO, GRUPOS_SOLBAJO } from './escenas_solbajo.js?v=5b26c4c451';
import { ESCENAS_AHORA, GRUPOS_AHORA } from './escenas_ahora.js?v=5b26c4c451';
import { ESCENAS_CONDUCTOR, GRUPOS_CONDUCTOR } from './escenas_conductor.js?v=5b26c4c451';
import { ESCENAS_LARGOS, GRUPOS_LARGOS } from './escenas_largos.js?v=5b26c4c451';
import { ESCENAS_PERMISOS, GRUPOS_PERMISOS } from './escenas_permisos.js?v=5b26c4c451';
import { NUEVAS_ESCENAS, NUEVOS_GRUPOS } from './escenas_nuevas.js?v=5b26c4c451';      // los casos del 28/12/2026
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const B = (ruta, x = {}) => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ruta, ...x });
const C = (ruta, x = {}) => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ruta, ...x });

// Los grupos, en el orden del catálogo (Autoescuela\GRUPOS_de_casos.md).
const ORDEN = ['abierto', 'lugares', 'cruces', 'sinsenales', 'senales', 'manda', 'n_luces', 'marcas', 'glorietas', 'n_glorietas', 'estrechos', 'peatones', 'n_peatones', 'sorpresas', 'ciudad', 'pilar', 'bicis', 'dosruedas', 'n_dosruedas', 'x_motos', 'urgencias', 'animales', 'carriles', 'incorporaciones', 'adelantar', 'lentos', 'n_curvas', 'x_tierra', 'autovia', 'n_enlaces', 'x_vias', 'x_peajes', 'x_bordes', 'imprevistos', 'nieve', 'x_clima', 'especiales', 'giros', 'estacionar', 'n_maniobras', 'frenada', 'fisica', 'derrapes', 'ahora', 'conductor', 'vistas', 'cristal', 'solbajo', 'noche', 'visibilidad', 'malestado', 'averias', 'traccion', 'tresfrenadas', 'despues', 'n_apuros', 'x_coche', 'x_testigos', 'x_cadena', 'x_orden', 'x_control', 'x_masivo', 'remolques', 'largos', 'choques', 'carretera', 'permisos', 'temario'];
const puesto = g => { const i = ORDEN.indexOf(g.id); return i < 0 ? 99 : i; };
export const GRUPOS = [...NUEVOS_GRUPOS, ...GRUPOS_AVERIAS, ...GRUPOS_TRACCION, ...GRUPOS_FRENADAS, ...GRUPOS_MALESTADO, ...GRUPOS_DESPUES, ...GRUPOS_CARRETERA_REAL, ...GRUPOS_CRUCES, { id: 'glorietas', nombre: 'Glorietas' }, ...GRUPOS_PEATONES, ...GRUPOS_TRAMOS, ...GRUPOS_CARRETERA2, ...GRUPOS_CIUDAD2, ...GRUPOS_DOSRUEDAS, ...GRUPOS_CHOQUES, ...GRUPOS_ESTACIONAR, ...GRUPOS_LENTOS, ...GRUPOS_FRENADA, ...GRUPOS_FISICA, ...GRUPOS_ANIMALES, ...GRUPOS_NOCHE, ...GRUPOS_CRISTAL, ...GRUPOS_SOLBAJO, ...GRUPOS_AHORA, ...GRUPOS_CONDUCTOR, ...GRUPOS_VISIBILIDAD, ...GRUPOS_REMOLQUES, ...GRUPOS_LARGOS, ...GRUPOS_PILAR, ...GRUPOS_SORPRESAS, ...GRUPOS_CIUDAD_REAL, ...GRUPOS_TEMARIO, ...GRUPOS_AUTOPISTA, ...GRUPOS_DERRAPES, ...GRUPOS_NIEVE, ...GRUPOS_CARRILES_ESPECIALES, ...GRUPOS_MANDA, ...GRUPOS_MARCAS, ...GRUPOS_SINSENALES, ...GRUPOS_PERMISOS].sort((a, b) => puesto(a) - puesto(b));

export const ESCENAS = [
  {
    id: 'G-01', grupo: 'glorietas', corto: 'Entrar en la glorieta', titulo: 'Entrar: el que está dentro pasa primero', glorieta: { carriles: 1 }, yo: 'A',
    norma: 'Señal R-1; RGC arts. 56.5 y 57.1.c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera', ok: true,
        actores: [A({ entra: 3, salidas: 2 }, { s0: 17.5, t0: 0.6 }), B({ entra: 2, salidas: 2 }, { s0: 40 })],
        textos: { inicio: 'A llega a la glorieta. B va a entrar antes que él, por su izquierda.', 'A:cede': 'A frena en el ceda el paso: B ya está dentro y pasa primero.', 'A:entra': 'Pasado B, A entra y gira dejando el centro a su izquierda.', fin: 'Quien está dentro tiene preferencia sobre quien quiere entrar.' } },
      { n: 'Mal: se cuela', ok: false,
        actores: [A({ entra: 3, salidas: 2 }, { s0: 17.5, t0: 0.6, cede: false, atento: false }), B({ entra: 2, salidas: 2 }, { s0: 40 })],
        textos: { inicio: 'A llega a la glorieta. B va a entrar antes que él, por su izquierda.', 'B:entra': 'B ya está dentro. A sigue sin frenar.', choque: 'Golpe. A ha entrado sin ceder el paso.', fin: 'A tenía que haber esperado en el ceda el paso: B estaba dentro.' } },
    ],
  },
  {
    id: 'G-03', grupo: 'glorietas', corto: 'No vale «la derecha»', titulo: 'Aquí no vale «la derecha»', glorieta: { carriles: 1 }, yo: 'A',
    norma: 'Señal R-1; RGC arts. 56.5 y 57.1.c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: B espera', ok: true,
        actores: [A({ entra: 2, salidas: 2 }, { s0: 40 }), B({ entra: 3, salidas: 2 }, { s0: 17.5, t0: 0.6 })],
        textos: { inicio: 'A va a entrar en la glorieta. B llega por la entrada siguiente, a la derecha de A.', 'B:cede': 'A ya está dentro. B llega por su derecha, pero le deja pasar.', 'B:entra': 'B entra cuando A ha pasado.', fin: 'En las glorietas no se aplica la regla de la derecha: manda estar dentro.' } },
      { n: 'Mal: B entra «porque viene por la derecha»', ok: false,
        actores: [A({ entra: 2, salidas: 2 }, { s0: 40 }), B({ entra: 3, salidas: 2 }, { s0: 17.5, t0: 0.6, cede: false, atento: false })],
        textos: { inicio: 'A va a entrar en la glorieta. B llega por la entrada siguiente, a la derecha de A.', 'A:entra': 'A ya está dentro. B no frena: cree que manda la derecha.', choque: 'Golpe. B tenía que ceder.', fin: 'B tenía que haber cedido el paso: A estaba dentro.' } },
    ],
  },
  {
    id: 'G-05', grupo: 'glorietas', corto: 'Dentro por el interior', titulo: 'El de dentro va por el carril interior', glorieta: { carriles: 2 }, yo: 'A',
    norma: 'Señal R-1; RGC arts. 56.5 y 57.1.c', fuente: 'Norma e interpretación',
    variantes: [
      { n: 'Bien: espera, aunque B vaya por el interior', ok: true,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 2 }, { s0: -18, t0: 5.3 }), B({ entra: 1, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 218, a: 1 }] }, { s0: 0 })],
        textos: { inicio: 'B va a entrar antes, por el carril interior. A quiere entrar por el exterior.', 'A:cede': 'A espera: pasa primero quien ya está dentro, vaya por el carril que vaya.', 'B:cambia0': 'B pasa al carril exterior para salir. Lo encuentra libre.', 'A:entra': 'A entra detrás.', fin: 'Si A hubiera entrado, habría ocupado el carril que B necesitaba para salir.' } },
      { n: 'Mal: entra a la vez', ok: false,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 2 }, { s0: -18, t0: 5.3, ignoraInterior: true }), B({ entra: 1, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 198, a: 1 }] }, { s0: 0 })],
        textos: { inicio: 'B va a entrar antes, por el carril interior. A quiere entrar por el exterior.', 'B:cedeCarril': 'A entra. B iba a pasar al exterior para salir y tiene que frenar.', 'B:entra': 'B ya está dentro. A ve libre el carril exterior y no piensa esperar.', choque: 'Golpe de costado.', fin: 'A ha quitado el sitio a quien ya estaba dentro.' } },
    ],
  },
  {
    id: 'G-11', grupo: 'glorietas', corto: 'Vuelta por el exterior', titulo: 'Dar la vuelta por el carril exterior', glorieta: { carriles: 2 }, yo: 'A',
    norma: 'RGC art. 74.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: B se coloca detrás', ok: true,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -18, vel: { anillo: 27 } }), B({ entra: 3, cEnt: 0, anillo: 0, salidas: 2, cambios: [{ en: 92, a: 1, dur: 30 }] }, { s0: -17.5, vel: { anillo: 19 }, t0: 0.8 })],
        textos: { inicio: 'A va a dar la vuelta por el carril exterior. B, por el interior, quiere salir en la segunda salida.', 'B:cambia0': 'B deja pasar a A y se coloca detrás, en el exterior.', 'B:sale': 'B sale desde el carril exterior.', fin: 'A puede seguir por el exterior. El que cambia de carril es quien cede.' } },
      { n: 'Mal: B le corta', ok: false,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -18, vel: { anillo: 27 }, t0: 0.8 }), B({ entra: 3, cEnt: 0, anillo: 0, salidas: 2 }, { s0: -17.5, vel: { anillo: 22 }, atento: false })],
        textos: { inicio: 'A va a dar la vuelta por el carril exterior. B, por el interior, quiere salir en la segunda salida.', 'A:entra': 'A va por el exterior. B, por el interior, no le mira.', choque: 'Golpe. B sale desde el interior y corta a A.', fin: 'B tenía que ceder: quien cambia de carril deja pasar al que ya va por él.' } },
    ],
  },
  {
    id: 'G-12', grupo: 'glorietas', corto: 'Tercera salida', titulo: 'A la tercera salida por el carril interior', glorieta: { carriles: 2 }, yo: 'A',
    norma: 'RGC arts. 74.2 y 77; criterio DGT', fuente: 'DGT',
    variantes: [
      { n: 'Bien: con el exterior libre', ok: true,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 188, a: 1 }] }, { s0: -17.5 })],
        textos: { inicio: 'A va a la tercera salida. Entra por el carril izquierdo y usa el interior.', 'A:cambia0': 'Pasada la segunda salida, avisa y al exterior.', 'A:sale': 'A sale desde el carril exterior.', fin: 'El interior sirve para circular; para salir hay que estar antes en el exterior.' } },
      { n: 'Bien: con un coche en el exterior', ok: true,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 188, a: 1 }] }, { s0: -17.5 }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -18, vel: { anillo: 28 } })],
        textos: { inicio: 'A va a la tercera salida por el interior. B entra a la vez por el carril derecho y va por el exterior.', 'B:entra': 'B circula por el exterior, un poco por detrás de A: justo donde A peor lo ve.', 'A:cedeCarril': 'A quiere pasar al exterior: mira y ve a B. Cede.', 'A:cambia0': 'A se coloca detrás de B.', 'A:sale': 'A sale desde el exterior.', fin: 'Al pasar al exterior, cede quien se cambia.' } },
      { n: 'Mal: sale desde el interior', ok: false,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 3 }, { s0: -17.5, atento: false }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 4 }, { s0: -16, vel: { anillo: 28 } })],
        textos: { inicio: 'A va a la tercera salida por el interior. B entra a la vez por el carril derecho y va por el exterior.', 'B:entra': 'B circula por el exterior, un poco por detrás de A: justo donde A peor lo ve.', choque: 'Golpe de costado. A ha salido desde el interior sin dejar pasar a B.', fin: 'Con intermitente o sin él, B va primero. Déjalo pasar, ponte en el exterior y sal desde ahí.' } },
    ],
  },
  {
    id: 'G-14', grupo: 'glorietas', corto: 'Adelantar dentro', titulo: 'Adelantar dentro de la glorieta', glorieta: { carriles: 2 }, yo: 'A',
    norma: 'RGC arts. 87.1.c.1.º, 82 y 74.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: vuelve con hueco', ok: true, finCon: 'A',
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 200, a: 1 }] }, { s0: -17.5, vel: { anillo: 30 }, atento: false }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 4 }, { s0: 40, vel: { llega: 30, anillo: 13, sale: 30 } })],
        textos: { inicio: 'B va despacio por el carril exterior. A viene detrás, más rápido.', 'A:entra': 'A entra por el interior y adelanta a B por su izquierda. Está permitido.', 'A:cambia0': 'Con B ya lejos por detrás, A pasa al exterior y sale.', fin: 'En una glorieta se puede adelantar. Como norma general, por la izquierda.' } },
      { n: 'Mal: vuelve demasiado pronto', ok: false,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 2, cambios: [{ en: 100, a: 1, cede: false, dur: 20 }] }, { s0: -17.5, vel: { anillo: 30 }, t0: 1.3 }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 4 }, { s0: 22, vel: { llega: 30, anillo: 18, sale: 30 } })],
        textos: { inicio: 'B va despacio por el carril exterior. A viene detrás, más rápido.', 'A:entra': 'A adelanta a B por el interior y quiere salir ya.', choque: 'Golpe. A se ha echado al exterior sin hueco.', fin: 'Si no hay hueco para volver al exterior, se sigue por el interior.' } },
    ],
  },
  {
    id: 'G-18', grupo: 'glorietas', corto: 'Salir avisando', titulo: 'Salir desde el exterior, avisando', glorieta: { carriles: 2 }, yo: 'A',
    norma: 'RGC arts. 74.1, 109 y 77', fuente: 'Norma',
    variantes: [
      { n: 'Bien: con intermitente', ok: true,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 2 }, { s0: -18 }), C({ entra: 1, cEnt: 1, anillo: 1, salidas: 2 }, { s0: -18, t0: 4.6, hueco: 5 })],
        textos: { inicio: 'A va a ir por el exterior y a salir en la segunda salida. C llega por esa misma calle para entrar.', 'C:entra': 'A sale con el intermitente derecho puesto. C lo ha visto y entra sin esperar más.', 'C:cede': 'C cede: A está dentro y todavía no ha avisado de que sale.', fin: 'El intermitente dice a los demás lo que vas a hacer.' } },
      { n: 'Mal: sin intermitente', ok: false,
        actores: [A({ entra: 3, cEnt: 1, anillo: 1, salidas: 2, int: false }, { s0: -18 }), C({ entra: 1, cEnt: 1, anillo: 1, salidas: 2 }, { s0: -18, t0: 4.6, hueco: 5 })],
        textos: { inicio: 'A va a ir por el exterior y a salir en la segunda salida. C llega por esa misma calle para entrar.', 'C:cede': 'C no sabe si A va a salir o a seguir: frena y espera.', 'A:sale': 'A sale sin haber avisado.', 'C:entra': 'C entra cuando A ya se ha ido.', fin: 'Sin intermitente, los demás tienen que adivinar.' } },
    ],
  },
  {
    id: 'G-19', grupo: 'glorietas', corto: 'La «cruzada»', titulo: 'La «cruzada»: salir desde el carril interior', glorieta: { carriles: 2 }, yo: 'A', dur: 75,
    norma: 'RGC art. 74.2; criterio DGT', fuente: 'Norma; DGT',
    variantes: [
      { n: 'Mal: sale desde el interior', ok: false,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 2 }, { s0: -17.5, atento: false, vel: { anillo: 22 } }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -18, vel: { anillo: 27 }, t0: 0.8 })],
        textos: { inicio: 'A va por el interior y B a su lado, por el exterior. La salida de A es la segunda.', 'B:entra': 'A quiere salir ya, pero tiene a B al lado.', choque: 'Golpe de costado. A ha salido desde el interior.', fin: 'Desde el interior no se sale directamente: A tenía que ceder a B.' } },
      { n: 'Bien: otra vuelta', ok: true,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 6, cambios: [{ en: 262, a: 1 }] }, { s0: -17.5, vel: { anillo: 22 } }), B({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -18, vel: { anillo: 27 }, t0: 0.8 })],
        textos: { inicio: 'A va por el interior y B a su lado, por el exterior. La salida de A es la segunda.', 'A:cambia0': 'Con el exterior libre, A pone el intermitente y se cambia.', 'A:sale': 'Ahora sí: A sale desde el exterior.', 'A:cedeCarril': 'El exterior va ocupado: A deja pasar su salida y sigue girando.', fin: 'Aquí, si no llegas a tu salida, otra vuelta. En una turboglorieta no: allí cada carril lleva a la suya.' } },
    ],
  },
  {
    id: 'G-22', grupo: 'glorietas', corto: 'Salida perdida', titulo: 'No llegas a tu salida', glorieta: { carriles: 2 }, yo: 'A', dur: 80,
    norma: 'Criterio DGT; RGC art. 74.2', fuente: 'DGT',
    variantes: [
      { n: 'Bien: otra vuelta', ok: true,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 6, cambios: [{ en: 285, a: 1 }] }, { s0: -17.5, vel: { anillo: 23 } }),
          B({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -13, vel: { anillo: 27 } }), C({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -25.5, vel: { anillo: 27 } }),
          { id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ruta: { entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, s0: -38, vel: { anillo: 27 } }],
        textos: { inicio: 'A va por el interior. El carril exterior va lleno: B, C y D.', 'B:sale': 'A no encuentra hueco antes de su salida. No se para ni fuerza: sigue girando.', 'A:cambia0': 'Cuando el exterior queda libre, A se cambia.', 'A:sale': 'A sale en la segunda vuelta.', fin: 'Dar otra vuelta cuesta quince segundos. Forzar la salida, un golpe. Si tu carril obliga a salir, sales y buscas otro camino.' } },
      { n: 'Mal: se para dentro', ok: false,
        actores: [A({ entra: 3, cEnt: 0, anillo: 0, salidas: 2, cambios: [{ en: 100, a: 1, dur: 24 }] }, { s0: -17.5, vel: { anillo: 23 }, paraEn: [{ ang: 96, hasta: 16.5 }] }),
          B({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -13, vel: { anillo: 27 } }), C({ entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, { s0: -25.5, vel: { anillo: 27 } }),
          { id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ruta: { entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, s0: -38, vel: { anillo: 27 } },
          { id: 'E', nombre: 'E', tipo: 'turismo', color: GRIS, ruta: { entra: 3, cEnt: 0, anillo: 0, salidas: 3, cambios: [{ en: 200, a: 1 }] }, s0: -34 }],
        textos: { inicio: 'A va por el interior. El carril exterior va lleno: B, C y D. Detrás de A viene E.', 'A:cedeCarril': 'A quiere su salida y el exterior va lleno: frena en mitad de la glorieta.', 'A:para': 'A se queda parado dentro de la glorieta. E, que venía detrás, también tiene que parar.', choque: 'Alcance dentro de la glorieta.', fin: 'Pararse dentro de la glorieta crea el peligro que se quería evitar.' } },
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
        textos: { inicio: 'Un camión articulado entra en la glorieta. A viene detrás y ve libre el carril interior.', 'A:entra': 'A se mete por el interior para adelantarlo.', choque: 'El remolque corta la curva y lo atrapa.', fin: 'El camión debe respetar el otro carril, pero puede no verte. No te pongas donde barre el remolque.' } },
    ],
  },
];
ESCENAS.push(...ESCENAS_CARRETERA_REAL, ...ESCENAS_CRUCES, ...ESCENAS_PEATONES, ...ESCENAS_TRAMOS, ...ESCENAS_CARRETERA2, ...ESCENAS_CIUDAD2, ...ESCENAS_CHOQUES, ...ESCENAS_ESTACIONAR, ...ESCENAS_LENTOS, ...ESCENAS_FRENADA, ...ESCENAS_FISICA, ...ESCENAS_ANIMALES, ...ESCENAS_NOCHE, ...ESCENAS_CRISTAL, ...ESCENAS_SOLBAJO, ...ESCENAS_AHORA, ...ESCENAS_CONDUCTOR, ...ESCENAS_VISIBILIDAD, ...ESCENAS_REMOLQUES, ...ESCENAS_LARGOS, ...ESCENAS_PILAR, ...ESCENAS_SORPRESAS, ...ESCENAS_CIUDAD_REAL, ...ESCENAS_TEMARIO, ...ESCENAS_AUTOPISTA, ...ESCENAS_DERRAPES, ...ESCENAS_NIEVE, ...ESCENAS_CARRILES_ESPECIALES, ...ESCENAS_MANDA, ...ESCENAS_MARCAS, ...ESCENAS_SINSENALES);
ESCENAS.push(...ESCENAS_DOSRUEDAS, ...ESCENAS_MALESTADO, ...ESCENAS_DESPUES, ...ESCENAS_AVERIAS, ...ESCENAS_TRACCION, ...ESCENAS_FRENADAS);
ESCENAS.push(...ESCENAS_PERMISOS);
ESCENAS.push(...NUEVAS_ESCENAS);
ponSenales(ESCENAS);      // las señales de la calle que faltaban en cada una (senales_calle.js)
