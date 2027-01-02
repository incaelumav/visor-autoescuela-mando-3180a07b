// relieve.js — el terreno de «Dénia libre»: cotas del MDT05 (IGN) cada 10 m. alto(x, y) coincide con los triángulos que dibuja suelo.js. x al este, y al norte.
export const X0 = -2100, Y1 = 1900, NX = 421, NY = 381, PASO = 10, AGUA = -0.55, ACERA = 0.13;
export async function cargaRelieve() {
  const [r, f] = await Promise.all(['relieve.bin', 'relieve_borde.bin'].map(n => fetch(new URL('../denia/d/' + n, import.meta.url)))); if (!r.ok) throw Error('relieve'); const F = f.ok ? new Int16Array(await f.arrayBuffer()) : null, b = new Int16Array(await r.arrayBuffer()), Z = new Float32Array(NX * NY);
  const at = (i, j) => b[Math.max(0, Math.min(NY - 1, j)) * NX + Math.max(0, Math.min(NX - 1, i))] / 100;      // un suavizado corto: las cotas vienen redondeadas y hacían escalones
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let s = 0, p = 0; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const w = Math.exp(-(a * a + c * c) / 2.4); s += at(i + a, j + c) * w; p += w; } Z[j * NX + i] = Math.max(0.35, s / p); }
  // fuera de la ciudad: una franja de 500 a 1.100 m cada 20 m (d/relieve_borde.bin, MDT05 del IGN; en el borde vale lo mismo que la ciudad). La misma que dibuja lejano.js: por ahí siguen las carreteras
  const FX = -3200, FY = 2400, FW = 291, FH = 251, FP = 20, fuera = (x, y) => { let u = (x - FX) / FP, v = (FY - y) / FP; u = u < 0 ? 0 : u > FW - 1.001 ? FW - 1.001 : u; v = v < 0 ? 0 : v > FH - 1.001 ? FH - 1.001 : v; const i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * FW + i; return ((F[o] * (1 - f) + F[o + 1] * f) * (1 - g) + (F[o + FW] * (1 - f) + F[o + FW + 1] * f) * g) / 100; };
  try { const q = await fetch(new URL('../denia/d/relieve_muralla.json', import.meta.url)); if (q.ok) for (const [k, z] of Object.entries(await q.json())) Z[k] = z; } catch { /* sin retoque */ }      // al pie de la muralla norte del Castell el borde va liso (detalle/relieve_muralla.mjs)
  try { const q = await fetch(new URL('../denia/d/relieve_calles.json', import.meta.url)); if (q.ok) for (const [k, z] of Object.entries(await q.json())) Z[k] = z; } catch { /* sin retoque */ }      // calles lisas: el MDT05 viene redondeado al metro y la ladera del Castell se metía en la calzada (lugares/video_paseo/alisa.mjs)
  function alto(x, y) {
    if (F && (x < X0 || x > -X0 || y > Y1 || y < -Y1)) return fuera(x, y);
    let u = (x - X0) / PASO, v = (Y1 - y) / PASO; u = u < 0 ? 0 : u > NX - 1.001 ? NX - 1.001 : u; v = v < 0 ? 0 : v > NY - 1.001 ? NY - 1.001 : v; const i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * NX + i, a = Z[o], b = Z[o + 1], c = Z[o + NX], d = Z[o + NX + 1];
    return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);      // la diagonal va de b a c
  }
  return { Z, alto };
}
