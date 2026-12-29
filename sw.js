// sw.js — servicio mínimo del mando, para que el móvil lo pueda instalar como aplicación (lo pide Chrome) y para que abra aunque no haya red.
//
// Regla: la red va SIEMPRE primero. Cada archivo del mando se pide al servidor comprobando que no haya cambiado (sin fiarse de la copia del
// navegador) y lo que llega se guarda de repuesto. Solo si no hay conexión se sirve lo guardado. Así nunca se queda pegada una versión vieja:
// con red, lo que se ve es lo último publicado. Sin red el mando abre, pero no puede enlazar (dice "No hay internet").
// Solo toca los archivos de esta carpeta (su ámbito). Lo de fuera (PeerJS de la CDN, las miniaturas de ../flycase) pasa de largo, como si no estuviera.
// La sala (?sala=…) no se guarda: la copia de repuesto se apunta por la ruta del archivo, sin lo que va detrás de "?".
const NOMBRE = "mandovial-v6";
// En esta web el mando comparte carpeta con el visor (modelos, cielos y texturas, que pesan decenas de megas): el servicio solo se ocupa
// de los archivos del mando así. El visor va aparte, más abajo: lo que lleva número de publicación o casi nunca cambia (motor, texturas, coches) se sirve
// de lo guardado sin preguntar, para que abra enseguida con mal internet; su página (index.html) se pide a la red, y si tarda más de 5 s se usa la guardada.
const CASCO = "visorvial-casco", PESO = "visorvial-peso-ad640d27", PESADOS = /^(motor|texturas|cielos|modelos|senales)\/./, PAGINA = /^(index\.html)?$/;
const MIOS = /^(mando\.html|mando_movil\.js|canal\.js|plano_lineas\.js|repetidor\.js|manifest\.webmanifest|iconos\/[\w.-]+)$/;

self.addEventListener("install", () => self.skipWaiting());         // la versión nueva del servicio entra en el acto, sin esperar a que se cierren las pestañas
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if ((k.startsWith("mandovial-") && k !== NOMBRE) || (k.startsWith("visorvial-peso-") && k !== PESO)) await caches.delete(k);
  await self.clients.claim();
})()));

const cajon = (u) => { const r = u.pathname.slice(new URL(self.registration.scope).pathname.length); return PESADOS.test(r) ? PESO : /\.js$/.test(r) && /^[0-9a-f]{10}$/.test(u.searchParams.get("v") || "") ? CASCO : ""; };
async function deGuardado(u) {
  const c = await caches.open(cajon(u)), g = await c.match(u.href); if (g) return g;
  const r = await fetch(u.href); if (r.ok && r.type === "basic") c.put(u.href, r.clone()).catch(() => {}); return r;
}
async function pagina(e, u) {
  const c = await caches.open(CASCO), clave = self.registration.scope;
  const red = fetch(u.href, { cache: "no-cache" }).then(async (r) => {
    if (r.ok && r.type === "basic") { const t = await r.clone().text(), n = (t.match(/app\.js\?v=([0-9a-f]{10})/) || [])[1]; await c.put(clave, r.clone()); if (n) for (const k of await c.keys()) if (k.url !== clave && !k.url.endsWith("v=" + n)) await c.delete(k); }      // publicación nueva: fuera lo de la anterior
    return r;
  });
  const g = await c.match(clave); if (!g) return red;
  e.waitUntil(red.catch(() => {})); return Promise.race([red.catch(() => g), new Promise((ok) => setTimeout(() => ok(g), 5000))]);
}
// La primera visita baja todo antes de que este servicio mande: la página le dice qué ha usado y él lo guarda.
self.addEventListener("message", (e) => { const L = e.data && e.data.guarda; if (!Array.isArray(L)) return; e.waitUntil((async () => {
  const U = [self.registration.scope, ...L].map((x) => new URL(x)).filter((u) => u.origin === self.location.origin && u.href.startsWith(self.registration.scope)); let i = 0;
  const uno = async () => { while (i < U.length) { const u = U[i++]; try { if (cajon(u)) await deGuardado(u); else if (u.href === self.registration.scope) { const c = await caches.open(CASCO); if (!await c.match(u.href)) { const r = await fetch(u.href); if (r.ok) await c.put(u.href, r); } } } catch (x) { /* otra vez será */ } } };
  await Promise.all([uno(), uno(), uno()]);
})()); });

self.addEventListener("fetch", (e) => {
  const p = e.request; if (p.method !== "GET") return;
  const u = new URL(p.url); if (u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (cajon(u)) { e.respondWith(deGuardado(u)); return; }
  if (p.mode === "navigate" && PAGINA.test(u.pathname.slice(new URL(self.registration.scope).pathname.length))) { e.respondWith(pagina(e, u)); return; }
  if (!MIOS.test(u.href.slice(self.registration.scope.length).split(/[?#]/)[0])) return;
  const clave = u.origin + u.pathname;
  e.respondWith((async () => {
    try {
      const r = await fetch(u.href, { cache: "no-cache", credentials: "same-origin" });
      if (r.ok && r.type === "basic") { const copia = r.clone(); e.waitUntil(caches.open(NOMBRE).then((c) => c.put(clave, copia)).catch(() => {})); }
      return r;
    } catch (err) {
      const guardado = await caches.match(clave); if (guardado) return guardado;
      throw err;
    }
  })());
});
