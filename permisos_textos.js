// permisos_textos.js — lo que se ha repasado A MANO de los textos, para que sigan siendo ciertos con otro vehículo. La simulación no lee.
// VETOS: escenas que saldrían bien simuladas pero cuyo texto (o norma) es de coche. clave de FRASE (permisos.js) → permiso → escenas.
// CAMBIOS: palabras que se cambian al vestir la escena; {el}, {del}… salen de PALABRAS. REPASADAS: hasta dónde se ha leído. Una escena nueva que nombre algo de
// DELICADAS no se ofrece hasta que alguien la lea y la apunte en REPASADAS (y, si hace falta, en VETOS o CAMBIOS).
export const PALABRAS = {
  AM: { el: 'el ciclomotor', El: 'El ciclomotor', del: 'del ciclomotor', un: 'un ciclomotor', Un: 'Un ciclomotor', mi: 'mi ciclomotor', vol: 'manillar', lo: 'lo', oa: 'o', alque: 'al que' },
  A: { el: 'la moto', El: 'La moto', del: 'de la moto', un: 'una moto', Un: 'Una moto', mi: 'mi moto', vol: 'manillar', lo: 'la', oa: 'a', alque: 'a la que' },
  BR: { el: 'el coche', El: 'El coche', del: 'del coche', un: 'un coche', Un: 'Un coche', mi: 'mi coche', vol: 'volante', lo: 'lo', oa: 'o' },
  C: { el: 'el camión', El: 'El camión', del: 'del camión', un: 'un camión', Un: 'Un camión', mi: 'mi camión', vol: 'volante', lo: 'lo', oa: 'o' },
  D: { el: 'el autobús', El: 'El autobús', del: 'del autobús', un: 'un autobús', Un: 'Un autobús', mi: 'mi autobús', vol: 'volante', lo: 'lo', oa: 'o' },
}; PALABRAS.CR = PALABRAS.C;
const PESADOS = ['C', 'CR', 'D'], DOS = ['AM', 'A'];
const VETOS = [
  ['frena', ['BR', ...PESADOS], 'V-02 V-05 V-06 V-08 CR-02 VI-04 NO-07 AN-08 VL-03 SB-03 SB-10 TE-16 TE-12 V-04 AN-01 NO-04'], ['frena', ['AM'], 'AN-01 AN-08 V-02 V-05 V-06 V-08'],
  ['carril', ['AM', 'BR', ...PESADOS], 'CE-01 CE-03 CE-04'], ['carril', ['BR', ...PESADOS], 'CE-08 CE-10'],
  ['averia', DOS, 'RC-02 RC-09 AU-08 VI-05 VI-08 TE-07 DG-01 DG-05 DG-06 DG-07 DG-08 DG-10'], ['averia', ['C', 'CR'], 'TE-07 DG-08'], ['averia', ['D'], 'RC-02 RC-09 TE-07 DG-01 DG-08'],
  ['texto', DOS, 'RC-04 RC-07 RC-08 RC-11 AN-10 CH-07 F-05 F-06 TE-06 TE-12 TE-16 RU-09 RU-10 RU-11 U-09 E-06 ES-08 ES-10'], ['aparca', DOS, 'MV-09'],
  ['texto', ['AM', 'A', ...PESADOS], 'CH-08'], ['texto', PESADOS, 'RC-08 CR-10 CR-12 NV-03 NV-04 NV-05 ES-08 CH-07'], ['texto', ['BR'], 'GI-03 CR-12 NV-03 NV-04 CH-07'],
  ['parada', ['D'], 'ES-07 CA-07'], ['electrico', ['CR'], 'RU-05'], ['tunel', PESADOS, 'TE-05'], ['descanso', PESADOS, 'TE-12'],
  ['furgo', ['AM', 'A', 'BR', ...PESADOS], 'ES-04 ES-05 F-02 TP-08'],
  ['ayudas', [...DOS, ...PESADOS], 'AY-01 AY-02 AY-03 AY-04 AY-06 AY-07 AY-08 AY-09 AY-10'], ['ayudas', ['BR'], 'AY-01 AY-06 AY-09 AY-10'],
  ['texto', DOS, 'CO-01 CO-02 CO-03 CO-04 CO-05 CO-06 CO-07 CO-08 CO-09'], ['texto', PESADOS, 'CO-01 CO-03 CO-05 CO-08'], ['texto', ['D'], 'CO-02 CO-07 CO-09'],
];
const SINB = ['AM', 'A', 'BR', 'C', 'CR', 'D'];      // las luces del cuadro, la tracción y las tres frenadas llevan la física de un coche concreto
const DE_GRUPO = { cristal: ['luna', DOS], pilar: ['pilar', [...DOS, ...PESADOS]], nieve: ['nieve', DOS], derrapes: ['nieve', DOS], malestado: ['averia', DOS],
  averias: ['averia', SINB], traccion: ['traccion', SINB], tresfrenadas: ['frena', SINB] }, SALVO = 'ME-01';
const c = (...x) => x, El = c('El coche', '{El}'), el = c('el coche', '{el}'), del = c('del coche', '{del}');
export const CAMBIOS = {
  'RC-02': [del], 'C-02': [c('Tres coches', 'Tres vehículos')], 'C-05': [c('Cuatro coches', 'Cuatro vehículos')], 'S-04': [c('Dos coches', 'Dos vehículos')],
  'AD-05': [c('quepa mi coche', 'quepa')], 'AN-11': [c('quepa mi coche', 'quepa')], 'AD-07': [c('desde el coche', 'desde {el}')], 'L-07': [c('Desde el coche', 'Desde {el}')], 'AD-09': [c('el coche al que', '{el} {alque}')],
  'AD-10': [el, El, c('en el volante', 'en el {vol}')], 'CA-03': [c('Un turismo va', '{Un} va')], 'U-10': [El], 'CH-04': [del], 'CH-10': [c('tres coches', 'tres vehículos')],
  'ES-03': [c('dejar el coche', 'dejar {el}'), c('dejado el coche', 'dejado {el}'), c('rodear el coche', 'rodear {el}')], 'ES-06': [c('Dejar el coche', 'Dejar {el}'), c('dejar el coche', 'dejar {el}'), c('dejado el coche', 'dejado {el}'), c('el coche de A', '{el} de A')],
  'ES-07': [c('Dejar el coche', 'Dejar {el}'), c('dejado el coche', 'dejado {el}')], 'V-05': [El, el], 'V-06': [el, El], 'F-01': [El, c('el coche se va', '{el} se va'), c('mi coche', '{mi}'), c('cojo el volante', 'cojo el {vol}')],
  'AN-03': [c('deja el coche', 'deja {el}')], 'AN-04': [c('con el coche', 'con {el}')], 'CR-03': [c('el coche sigue', '{el} sigue')], 'SB-05': [c('Que mi coche se ve muy bien', 'Que se me ve muy bien')], 'SB-06': [c('volante', '{vol}')],
  'SB-02': [], 'SN-05': [c('sin asomar el morro', 'sin asomarse')], 'VI-09': [c('el coche gris', '{el} gris')], 'RU-05': [c('El coche de A es eléctrico', '{El} de A es eléctric{oa}')], 'RU-09': [c('en la puerta', 'en el costado')],
  'TE-03': [c('se le cala el coche', 'se le cala {el}')], 'TE-04': [c('Si el coche', 'Si {el}')], 'TE-06': [del, el], 'TE-13': [c('el coche es el invitado', 'quien conduce es el invitado')],
  'TE-15': [c('que el coche', 'que {el}'), c('sujeta el coche', 'sujeta {el}'), c('sujetas el coche', 'sujetas {el}'), c('El coche se lanza y A lo sujeta', '{El} se lanza y A {lo} sujeta'), c('el coche casi', '{el} casi')],
  'TE-17': [el, El], 'TE-20': [El, c('se lo lleve', 'se {lo} lleve')], 'AC-01': [el, El], 'NV-10': [el], 'MV-08': [del],
};
// En moto y en ciclomotor no se levanta el pie: se corta gas. No se toca si lo hace otro (B, C, K…).
const GAS = [[/(?<![B-Z] )\blevanta(s?) el pie/g, 'corta$1 gas'], [/(?<![B-Z] )\bLevantas el pie/g, 'Cortas gas'], [/\bLevanta el pie/g, 'Corta gas'], [/\blevanto el pie/g, 'corto gas'], [/\bLevanto el pie/g, 'Corto gas'], [/\blevantar el pie/g, 'cortar gas'], [/\bLevantar el pie/g, 'Cortar gas'],
  [/\blevantado el pie/g, 'cortado gas'], [/con el pie levantado/g, 'con el gas cortado'], [/el pie encima del freno/g, 'los dedos en el freno'], [/Con el pie ya puesto en el freno/g, 'Con los dedos ya en el freno'], [/con la mano o el parasol/g, 'con la mano'], [/Bajo la velocidad/g, 'Bajo la velocidad'], [/Piso a fondo/g, 'Gas a fondo'], [/Pisa a fondo/g, 'Frena a fondo']];
export function cambiaPalabras(id, p, s) {
  for (const [de, a] of CAMBIOS[id] || []) s = s.split(de).join(a.replace(/\{(\w+)\}/g, (q, k) => PALABRAS[p][k] ?? q)); if (DOS.includes(p)) for (const [de, a] of GAS) s = s.replace(de, a); return s;
}
export const DELICADAS = /\b(tu coche|sillas?|acompa\w+|pantalla|navegador|arn[eé]s|control de velocidad|mi coche|el coche|del coche|al coche|turismos?|maletero|cintur\w+|parabrisas|volante|cap[óo]|asientos?|copiloto|reposacabezas|airbag|limpiaparabrisas|ventanilla|pedal\w*|embrague|tri[áa]ngulos?|V-?16|chaleco|ABS|morro|pilar|parasol|metros por segundo)(?![\wáéíóúñ])/i;
export const REPASADAS = `G-1 G-3 G-5 G-11:12 G-14 G-18:19 G-22 G-28 RC-1:12 C-1:10 S-1:10 P-1:10 AD-1:10 AU-1:10 E-1:10 CA-1:10 I-1:10 B-1:10 U-1:10 GI-1:10 CH-1:10 ES-1:10 L-1:10 V-1:10 F-1:10 AN-1:15 NO-1:10 CR-1:12 SB-1:10 VI-1:10 R-1:6 VL-1:12 TP-1:10 SO-1:10 RU-1:12 TE-1:20 IA-1:10 TJ-1:5 AC-1:5 NV-1:10 CE-1:10 QM-1:11 MV-1:10 SN-1:10 DR-1:12 ME-1:13 DG-1:10 PE-1:54 AY-1:10 CO-1:10`;
const hasta = REPASADAS.split(' ').map(x => { const [g, a, b] = x.split(/[-:]/); return [g, +a, +(b || a)]; });
export const repasada = id => { const [g, n] = id.split('-'); return hasta.some(([h, a, b]) => h === g && +n >= a && +n <= b); };
export function vetoDe(esc, p, q) {
  for (const [k, ps, ids] of VETOS) if (ps.includes(p) && ids.split(' ').includes(esc.id)) return k;
  const G = DE_GRUPO[esc.grupo]; if (G && G[1].includes(p) && !SALVO.split(' ').includes(esc.id)) return G[0];
  if (repasada(esc.id)) return ''; const t = [esc.titulo, ...esc.variantes.flatMap(v => [v.n, ...Object.values(v.textos || {})]), q ? JSON.stringify([q.p, q.op, q.porque]) : ''].join(' '); return DELICADAS.test(t) ? 'repasar' : '';
}
