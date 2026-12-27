// techo.js — lo que hay bajo techo (un túnel) ni se moja ni se nieva. Lo comparten lluvia.js, nieve.js y suelo_tramo.js; ambiente.js pone el de la escena.
//   techoDe(g)       puntos de la vía bajo el túnel (g de tramos.js), para dejarlos en grupo.userData.techo; null si no hay túnel
//   ponTecho(datos)  el que vale ahora (null = ninguno)
//   GLSL_TECHO       float bajoTecho(vec3 p): 0 fuera … 1 dentro; junto a la boca cambia poco a poco (el agua entra unos metros)
const N = 13;      // puntos por túnel
export const U_TECHO = { uTecho: { value: new Float32Array(N * 3) }, uTechoAlto: { value: 0 } };      // x, z y medio ancho de cada punto; alto 0 = no hay
export function techoDe(g) {
  if (!g || !g.tunel) return null; const T = g.tunel, p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = T.u0 + (T.u1 - T.u0) * i / (N - 1), a = g.pavDer(u, 1) + T.hastial, b = g.pavDer(u, -1) + T.hastial, q = g.xy(u, -(a - b) / 2);      // el centro del hueco: el lado derecho puede ser más ancho
    p[i * 3] = q[0]; p[i * 3 + 1] = -q[1]; p[i * 3 + 2] = (a + b) / 2 + 0.15;
  }
  return { p, alto: T.alto + 0.35 };
}
let puesto = null;
export function ponTecho(d) { d = d || null; if (d === puesto) return; puesto = d; U_TECHO.uTechoAlto.value = d ? d.alto : 0; if (d) U_TECHO.uTecho.value.set(d.p); }
export const GLSL_TECHO = `
#ifndef CON_TECHO
#define CON_TECHO
uniform vec3 uTecho[ ${N} ]; uniform float uTechoAlto;
float bajoTecho( vec3 p ) {
	if ( uTechoAlto <= 0.0 || p.y > uTechoAlto ) return 0.0;
	float dentro = 0.0, hasta = 0.0, total = 0.0;
	for ( int i = 0; i < ${N - 1}; i ++ ) total += distance( uTecho[ i ].xy, uTecho[ i + 1 ].xy );
	for ( int i = 0; i < ${N - 1}; i ++ ) {
		vec2 a = uTecho[ i ].xy, ab = uTecho[ i + 1 ].xy - a; float l = length( ab ); vec2 e = ab / l, q = p.xz - a; float t = dot( q, e );
		if ( t >= - 0.05 && t <= l + 0.05 && abs( q.x * e.y - q.y * e.x ) < mix( uTecho[ i ].z, uTecho[ i + 1 ].z, clamp( t / l, 0.0, 1.0 ) ) ) { float m = hasta + t; dentro = max( dentro, smoothstep( 0.0, 5.0, min( m, total - m ) ) ); }
		hasta += l;
	}
	return dentro;
}
#endif
`;
