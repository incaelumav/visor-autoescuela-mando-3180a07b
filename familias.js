// familias.js — el orden de los menús de casos: familia → grupo → casos. Los archivos de escenas no cambian (cada caso guarda su grupo de siempre): aquí se dice en qué grupo SE ENSEÑA.
// Un caso está en un solo grupo. Lo que no salga aquí cae en su grupo de siempre y, si ese no está en ninguna familia, en «Otros casos»: no se pierde nada (lo mira prueba_familias.mjs).
// Grupo: [id, nombre, 'grupos de origen y casos sueltos']. Un caso suelto manda sobre su grupo de origen.
const F = [
  ['abierto', 'Mundo abierto', [['abierto', 'La manzana', 'abierto']]],
  ['lugares', 'Lugares reales', [['lugares', 'Cruces de verdad', 'lugares']]],
  ['cruces', 'Cruces, señales y semáforos', [
    ['cruces', 'Cruces sin señales', 'cruces'], ['sinsenales', 'Caminos, fincas y pueblos', 'sinsenales'], ['senales', 'Stop, ceda y semáforos', 'senales LT-04 LT-14 TE-19'], ['manda', 'Qué señal manda', 'manda'],
    ['n_luces', 'Semáforos: casos difíciles', 'n_luces TA-13'], ['marcas', 'Marcas del suelo', 'marcas'], ['m_trenes', 'Trenes y tranvías', 'TE-03 TE-04 TA-02 TA-03 LT-02 LT-09 SN-04 GE-04']]],
  ['glorietas', 'Glorietas, giros y aparcar', [
    ['glorietas', 'Glorietas: lo básico', 'glorietas SN-09 TE-18'], ['n_glorietas', 'Glorietas especiales', 'n_glorietas'], ['giros', 'Giros y cambio de sentido', 'giros'], ['estacionar', 'Parar y aparcar', 'estacionar'], ['n_maniobras', 'Maniobras difíciles', 'n_maniobras']]],
  ['ciudad', 'Ciudad y peatones', [
    ['peatones', 'Peatones', 'peatones n_peatones TE-09 TE-10 TE-13'], ['sorpresas', 'Aparece de repente', 'sorpresas'], ['pilar', 'Tapado por el pilar', 'pilar'], ['estrechos', 'Calles estrechas y obras', 'estrechos'], ['x_masivo', 'Ciudad con mucho tráfico', 'x_masivo']]],
  ['dosruedas', 'Motos, bicis y patinetes', [
    ['bicis', 'Bicis', 'bicis DR-07 DR-08 DR-11 BM-01 BM-02 BM-03 BM-06 BM-07 BM-12 BM-13 TE-11'], ['m_patinetes', 'Patinetes', 'B-04 DR-09 DR-10 BM-04 BM-05 SO-09'], ['dosruedas', 'Motos', 'dosruedas n_dosruedas B-05 B-06'], ['x_motos', 'Motos al límite', 'x_motos'], ['m_moto_perm', 'Ciclomotor y permiso A', 'PE-01 PE-02 PE-03 PE-04 PE-05 PE-11 PE-12 PE-13']]],
  ['carretera', 'Carretera y campo', [
    ['adelantar', 'Adelantar', 'adelantar'], ['lentos', 'Adelantar a lentos y parados', 'lentos'], ['n_curvas', 'Curvas y rasantes', 'n_curvas TE-08'], ['x_tierra', 'Caminos de tierra', 'x_tierra'], ['animales', 'Animales', 'animales'], ['x_bordes', 'Vallas, medianas y cunetas', 'x_bordes']]],
  ['autopista', 'Autopista, túneles y peajes', [
    ['autovia', 'Autopista y autovía', 'autovia'], ['carriles', 'Carriles y arcén', 'carriles TE-14'], ['incorporaciones', 'Incorporarse y cambiar de carril', 'incorporaciones'], ['n_enlaces', 'Enlaces y retenciones', 'n_enlaces'], ['especiales', 'VAO, reversibles y otros carriles', 'especiales'],
    ['m_tuneles', 'Túneles', 'TU-01 TU-02 TU-03 TU-04 TU-05 TE-05 TE-06 TE-07 TA-01 TA-07 PE-42'], ['x_vias', 'Vías de servicio y volver atrás', 'x_vias'], ['x_peajes', 'Peajes', 'x_peajes'], ['imprevistos', 'Obras e imprevistos', 'imprevistos']]],
  ['tiempo', 'Tiempo, luz y cristales', [
    ['fisica', 'Viento, agua y lluvia', 'fisica VI-09 RC-08'], ['nieve', 'Nieve y hielo', 'nieve F-08'], ['x_clima', 'Tiempo extremo y desvíos', 'x_clima TA-04 TA-08 TA-09 RC-10 RC-11'], ['visibilidad', 'Niebla y luces', 'visibilidad'], ['noche', 'De noche y deslumbrado', 'noche'], ['solbajo', 'Sol bajo y brillos', 'solbajo NO-08 RC-07'], ['cristal', 'El cristal', 'cristal']]],
  ['conductor', 'Quien conduce', [
    ['conductor', 'Cansancio, prisa y distracciones', 'conductor TE-12 TA-06 TA-14 EN-14 V-07 V-08 MA-13'], ['vistas', 'Problemas de vista', 'vistas'], ['ahora', 'Ayudas y coches de ahora', 'ahora MA-07 MA-08 MA-09 MA-10 MA-11'], ['frenada', 'Velocidad, distancia y frenada', 'frenada TE-16 TE-17'], ['tresfrenadas', 'La misma frenada, a la vez', 'tresfrenadas']]],
  ['coche', 'El coche: testigos y averías', [
    ['averias', 'Testigos y averías', 'averias'], ['x_testigos', 'Se enciende un testigo', 'x_testigos'], ['x_coche', 'Puerta, calentón y coche parado', 'x_coche AU-08 VI-05 VI-06 TA-05 EN-13'], ['malestado', 'Ruedas, luces y amortiguadores', 'malestado F-06'],
    ['m_bajadas', 'Frenos quemados y bajadas', 'ME-03 ME-04 ME-05 ME-06 ME-07 ME-08 TE-15'], ['m_carga', 'Carga mal sujeta', 'ME-02 ME-11 EN-12 CV-14'], ['traccion', 'Tracción y 4x4', 'traccion'], ['derrapes', 'Tijera y aceite', 'derrapes']]],
  ['accidentes', 'Accidentes', [
    ['choques', 'Los choques más habituales', 'choques'], ['ciudad', 'Típicos en ciudad', 'ciudad'], ['carretera', 'Típicos en carretera', 'carretera'], ['x_cadena', 'Encadenados y reconstrucción', 'x_cadena'], ['despues', 'Después del golpe', 'despues VI-07 VI-08 TA-10 TA-11']]],
  ['agentes', 'Agentes, urgencias y controles', [
    ['urgencias', 'Vehículos de urgencia', 'urgencias LT-03 TA-12 CE-06 SI-01 SI-02 SI-03 SI-04 SI-05 SI-06 SI-07 SI-08 SI-09 SI-10'], ['x_orden', 'Señales de los agentes', 'x_orden TE-01 TE-02 QM-03 QM-11 LT-07 LT-11 LT-12'], ['x_control', 'Radares y controles', 'x_control TE-20']]],
  ['grandes', 'Camión, autobús y remolques', [
    ['largos', 'Vehículos largos y especiales', 'largos F-04 F-07 F-10'], ['remolques', 'Remolques y caravanas', 'remolques PE-21 PE-22'], ['m_camion', 'Llevas un camión', 'PE-31 PE-32 PE-33 PE-34 PE-41'], ['m_bus', 'Llevas un autobús', 'PE-51 PE-52 PE-53 PE-54']]],
];
const CASO = new Map(), ORIGEN = new Map(), FAM = new Map(), NOMBRE = new Map();
for (const [f, , gs] of F) for (const [g, n, de] of gs) { FAM.set(g, f); NOMBRE.set(g, n); for (const d of de.split(' ')) { const m = /^[A-Z]+-\d/.test(d) ? CASO : ORIGEN; if (m.has(d)) throw new Error('familias.js: repetido ' + d); m.set(d, g); } }
export const FAMILIAS = [...F.map(([id, nombre, gs]) => ({ id, nombre, grupos: gs.map(g => g[0]) })), { id: 'otros', nombre: 'Otros casos', grupos: [] }];
/** El grupo del menú en el que se enseña un caso. */
export const grupoMenu = e => CASO.get(e.id) || ORIGEN.get(e.grupo) || e.grupo || 'glorietas';
export const familiaDe = g => FAM.get(g) || 'otros';
/** Los grupos en su orden, con su familia; detrás, los de siempre que no estén en ninguna. */
export function gruposMenu(GRUPOS) {
  const l = []; for (const [f, , gs] of F) for (const [id, nombre] of gs) l.push({ id, nombre, fam: f });
  for (const g of GRUPOS) if (!FAM.has(g.id) && !ORIGEN.has(g.id)) l.push({ ...g, fam: 'otros' });
  return l;
}
export const CASOS_SUELTOS = [...CASO.keys()], ORIGENES = [...ORIGEN.keys()];
