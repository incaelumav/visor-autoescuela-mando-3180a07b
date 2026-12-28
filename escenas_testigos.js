// escenas_testigos.js — el ejemplo en 3D de las luces que no tienen escena propia (TE-puerta, TE-capo…): un coche en marcha, la luz se enciende en su cuadro y el coche
// hace lo que dice su ficha. escenaTestigo(id) → escena o null. No están en la lista de escenas: se fabrican al pedirlas, como los casos por señal.
import { DATOS, TESTIGO, familia } from './testigos_datos.js?v=3033a333ca';
const CAMION = ['aire', 'ralentizador', 'cabina'], ELEC = ['bateriaEV', 'enchufe', 'listo', 'potencia'], DIESEL = ['calentadores', 'agua', 'adblue', 'filtro', 'cuatro4', 'reductora', 'descenso', 'bloqueo'], QUIETO = ['enchufe', 'listo', 'inmovilizador', 'calentadores', 'cinturon'];
const LUZ = { pos: 'posicion', cruce: 'cruce', carretera: 'largas', nieblaDel: 'cruceNiebla', luzAuto: 'largas' }, NOCHE = ['pos', 'cruce', 'carretera', 'luzAuto'];
const hechas = new Map(), marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
export function escenaTestigo(id) {
  const k = /^TE-(\w+)$/.exec(id)?.[1], t = k && TESTIGO[k], d = DATOS[k]; if (!t || !d) return null; if (hechas.has(k)) return hechas.get(k);
  const camion = CAMION.includes(k), quieto = QUIETO.includes(k), para = !quieto && t.color === 'rojo', inter = k === 'intIzq' ? 'izq' : k === 'intDer' ? 'der' : null, v = camion ? 62 : k === 'reductora' || k === 'descenso' ? 14 : 70, u0 = quieto ? -30 : -150;
  const plan = quieto ? [marca({ t: 2.5 }, 'luz')] : [inter ? { cuando: { t: 2.5 }, haz: 'luces', que: inter, suceso: 'luz' } : marca({ t: 2.5 }, 'luz'), ...(para ? [{ cuando: { t: 5 }, haz: 'vel', v: 40 }, { cuando: { t: 5.5 }, haz: 'carril', a: 'arcen', orilla: 0.1, cede: false, dur: 3, suceso: 'aparta' }, { haz: 'para', u: u0 + 205 }, { haz: 'luces', que: 'emerg' }] : t.color === 'amarillo' ? [{ cuando: { t: 5.5 }, haz: 'vel', v: v * 0.8, suceso: 'aparta' }] : [marca({ t: 6 }, 'aparta')])];
  const e = { id: 'TE-' + k, grupo: 'catalogo', testigo: k, corto: t.nombre, titulo: t.nombre, yo: 'A', dur: 16, lado: 'F', sinZonas: true, mecanico: true, ambiente: NOCHE.includes(k) ? 'noche' : k === 'nieblaDel' ? 'niebla' : k === 'hielo' ? 'nieve' : undefined, via: { clase: 'convencional', vmax: 90, vista: 240 },
    norma: 'No es una norma: es el aviso del propio coche', fuente: 'Manual del fabricante. El dibujo y el color pueden cambiar de un coche a otro',
    variantes: [{ n: 'Qué hacer', ok: true, cola: 7, testigos: inter || LUZ[k] ? undefined : { [k]: { modo: 'fijo', desde: 2.5 } },
      actores: [{ id: 'A', nombre: camion ? 'A (tú, camión)' : 'A (tú)', tipo: camion ? 'camion' : 'turismo', color: 0x2f6fde, ...(camion ? {} : { modelo: ELEC.includes(k) ? 'tesla3' : DIESEL.includes(k) ? 'duster' : 'corolla' }), u: u0, v: quieto ? 0 : v, vel: v, atento: false, faros: LUZ[k] ? ['cruce', ['A:luz', LUZ[k]]] : 'cruce', ...(quieto ? { carril: 'arcen', orilla: 0.5 } : {}), plan: quieto ? [{ haz: 'para', ya: true, seg: 60 }] : plan }, { id: 'B', nombre: 'B', tipo: 'turismo', color: 0xd6453a, sentido: -1, u: 190, v: 68, vel: 68, faros: 'cruce' }],
      textos: { inicio: 'Vas conduciendo y se enciende una luz en el cuadro.', 'A:luz': d.que, 'A:aparta': d.haz, fin: `¿Se puede seguir? ${d.seguir}` } }] };
  if (quieto) e.variantes[0].textos = { inicio: d.que, 'B:luz': d.haz, fin: `¿Se puede seguir? ${d.seguir}` }, e.variantes[0].actores[1].plan = [marca({ t: 4.5 }, 'luz')], e.variantes[0].testigos = { [k]: { modo: 'fijo', desde: 0.5 } };
  if (k === 'cruce') e.variantes[0].actores[0].faros = ['posicion', ['A:luz', 'cruce']];
  void familia; hechas.set(k, e); return e;
}
