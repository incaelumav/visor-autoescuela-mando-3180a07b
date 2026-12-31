// mando_movil.js — el mando del visor de educación vial, para el móvil. Lo abre el teléfono al leer el QR que enseña el visor (botón "Móvil").
// ESTE ARCHIVO SE MONTA SOLO: sale de mando_movil.plantilla.js más los trozos que se cogen tal cual del mando del visor 3D (visor\mando\mando.js):
// la pantalla del código, las hojas, la bola que se lleva de sitio, las zonas de acercar y las bandejas de los botones de las esquinas.
// Para cambiarlo se toca la plantilla y se vuelve a montar (monta_mando.py); así los dos mandos se manejan igual.
//
// Toda la pantalla es el mando: un dedo en la mitad izquierda desplaza la vista de la pantalla grande y en la derecha la gira (los dos a la vez valen;
// dos dedos juntos acercan). En una esquina va la bola de vista, pequeña y movible; abajo, el plano de la glorieta con los vehículos y la barra del
// tiempo: al tocarlo se agranda y entonces se eligen vehículos tocándolos. Los botones de las esquinas (menú y escenas) se mantienen pulsados y abren
// una bandeja de casillas con submenús. En el centro, la franja de acercar y alejar. A los lados del plano, los botones del tiempo.
// El mando no guarda nada suyo: pide cosas al visor y dibuja lo que el visor le cuenta. Los mensajes están descritos en enlace_mando.js
// y, lo que cambió desde la versión 6 (luces por vehículo, marcadores, capturas, medidas, grupos de escenas, «Mi clase», plano con tren y túnel…), en PROTOCOLO_mando_v6.md.
import { abreCanal, limpiaSala, salaBonita, VERSION } from "./canal.js?v=12";
import { yoSoy, creaPanel } from "./aparatos.js?v=1";      // con número, para que no se mezcle un canal.js viejo guardado con un mando nuevo
import { prepara as preparaLineas, pinta as pintaLineas } from "./plano_lineas.js?v=10";      // el plano llega en líneas y se dibuja aquí, a la escala que se mira
import { PROBLEMAS, SANO, tiene as malVe, corregible, juicio } from "./datos_vista.js?v=1";      // la vista del conductor
import { mini, lupa, cierraLupa } from "./minis.js?v=1";      // la miniatura animada de cada situación
import { creaHojaModos } from "./mando_modos.js?v=4";      // los modos de clase
import { creaHojaTaller } from "./mando_taller.js?v=2";      // el Taller
const VERSION_MANDO = 45;                                            // la misma que en enlace_mando.js: si no coinciden, el mando avisa de que hay que refrescar
{ const q = document.getElementById("ver"); if (q) q.textContent = "v" + VERSION_MANDO; }      // a la vista en la cabecera: así se sabe qué programa tiene cargado el móvil
// Un QR o un enlace del mando de OTRO visor (el del BMW): en vez de quedarse en esta página con su código (enlazaría, pero con las opciones cambiadas),
// se abre la página de ese mando. Solo dentro de esta misma web.
function saltaAOtroMando(texto) {
  try {
    const u = new URL(String(texto || "").trim()); if (!/^https?:$/.test(u.protocol) || !/[?&]sala=/.test(u.search) || !/\/mando\.html$/.test(u.pathname)) return false;
    if (u.origin !== location.origin || u.pathname === location.pathname) return false;
    let w = window; try { if (window.top !== window && window.top.location.origin === location.origin) w = window.top; } catch (err) { /* marco ajeno: se queda en esta ventana */ }
    w.location.href = u.href; return true;      // si voy dentro del otro mando, es la ventana entera la que cambia
  } catch (err) { return false; }
}

const P = new URLSearchParams(location.search), sala = limpiaSala(P.get("sala") || new URLSearchParams(location.hash.slice(1)).get("sala")), via = P.get("via") === "bc" ? "bc" : "peer";
const $ = (id) => document.getElementById(id), entre = (x, a, b) => Math.max(a, Math.min(b, x));
const el = (tag, props, ...hijos) => { const e = Object.assign(document.createElement(tag), props || {}); e.append(...hijos); return e; };
const dpr = Math.min(2, window.devicePixelRatio || 1);

// ---------- Hojas (suben desde abajo): las usan el mando y la pantalla del código ----------
const hoja = $("hoja"), cuerpo = $("hojaCuerpo"), chips = $("hojaChips"); let hojaViva = "";
const cierraHoja = () => { hoja.hidden = true; hojaViva = ""; };
const montaHoja = (cual, titulo) => { const y = hojaViva === cual ? cuerpo.scrollTop : 0; hojaViva = cual; $("hojaTitulo").textContent = titulo; cuerpo.textContent = ""; chips.textContent = ""; chips.hidden = true; hoja.hidden = false; return y; };
hoja.addEventListener("click", (e) => { if (e.target === hoja) cierraHoja(); }); $("hojaCierra").addEventListener("click", cierraHoja);
const pulsa = (texto, alPulsar, puesto, menor) => { const b = el("button", { type: "button" }, texto); if (menor) b.append(el("small", { textContent: menor })); if (puesto != null) b.setAttribute("aria-pressed", String(!!puesto)); b.addEventListener("click", alPulsar); return b; };

// ---------- La última pantalla con la que se enlazó (para no tener que volver a escribir el código) ----------
const GUARDA = "mandovial.sala";      // esta página comparte dominio con el otro mando: cada uno guarda lo suyo con su nombre
const ultimaSala = () => { try { const q = JSON.parse(localStorage.getItem(GUARDA) || "null"), s = q && limpiaSala(q.s); if (s && s.length >= 8) return { sala: s, via: q.via === "bc" ? "bc" : "" }; } catch (err) { /* sin almacén */ } return null; };
const guardaSala = () => { try { localStorage.setItem(GUARDA, JSON.stringify({ s: sala, via: via === "bc" ? "bc" : "", t: Date.now() })); } catch (err) { /* no se guarda */ } };
// Lo que se escribe o se pega puede ser el código (con o sin guiones) o el enlace entero del QR (…/mando.html?sala=…): de los dos se saca la sala.
function salaDe(texto) {
  const t = String(texto || "").trim(), m = t.match(/[?&#]sala=([^&#\s]+)/i);
  if (m) { let s = m[1]; try { s = decodeURIComponent(s); } catch (err) { /* se queda como viene */ } return { sala: limpiaSala(s), via: /[?&]via=bc\b/i.test(t) ? "bc" : "" }; }
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(t) || /[/?=]/.test(t)) return { sala: "", via: "" };      // una dirección sin sala no vale
  return { sala: limpiaSala(t), via: "" };
}

// ---------- Pantalla completa y aplicación ----------
// Android (Chrome): el botón de arriba pone la página a pantalla completa, y además se puede instalar como aplicación.
// iPhone: Safari no deja poner una página a pantalla completa; allí el botón explica cómo añadirla a la pantalla de inicio (así se abre sin barras).
const raiz = document.documentElement, pideFS = raiz.requestFullscreen || raiz.webkitRequestFullscreen, saleFS = document.exitFullscreen || document.webkitExitFullscreen;
const puedeFS = !!pideFS && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true) !== false;
const enFS = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const comoApp = () => matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone === true;      // abierta desde su icono
const esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const ICO_FS = ['<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>'];      // entrar y salir
const bPantalla = $("bPantalla"); let instala = null;                // "instala": el ofrecimiento de instalar que da Chrome cuando la página cumple
function pintaPantalla() {
  const llena = enFS(), sinBarras = matchMedia("(display-mode: fullscreen)").matches;
  bPantalla.hidden = puedeFS ? sinBarras && !llena : !(esIOS && !comoApp());
  bPantalla.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICO_FS[llena ? 1 : 0] + "</svg>";
  bPantalla.setAttribute("aria-pressed", String(llena)); bPantalla.title = llena ? "Salir de pantalla completa" : puedeFS ? "Pantalla completa" : "Cómo verlo a pantalla completa"; bPantalla.setAttribute("aria-label", bPantalla.title);
  $("bApp").hidden = comoApp();
}
async function cambiaPantalla() {
  if (!puedeFS) { abreApp(); return; }
  try { if (enFS()) await saleFS.call(document); else await pideFS.call(raiz, { navigationUI: "hide" }); } catch (err) { abreApp(); }      // si el navegador no deja, se explica la otra manera
}
function abreApp() {
  montaHoja("app", "Pantalla completa y aplicación"); const p = (t) => el("p", { textContent: t });
  if (comoApp()) cuerpo.append(p("El mando ya está abierto como aplicación."));
  else if (esIOS) cuerpo.append(p("En iPhone, Safari no deja poner una página a pantalla completa. Para verlo sin barras, añade el mando a la pantalla de inicio:"),
    el("p", {}, "1. Pulsa ", el("b", { textContent: "Compartir" }), " (el cuadrado con la flecha hacia arriba)."), el("p", {}, "2. Elige ", el("b", { textContent: "Añadir a pantalla de inicio" }), "."),
    p("3. Abre el mando desde ese icono y escribe o pega el código de la pantalla (se recuerda el último)."));
  else {
    if (puedeFS) cuerpo.append(el("p", {}, "El botón de arriba a la derecha pone el mando a ", el("b", { textContent: "pantalla completa" }), " (y lo quita)."));
    cuerpo.append(instala ? p("También se puede instalar como aplicación: se abre desde su icono, sin la barra del navegador y tumbada.")
      : el("p", {}, "Para instalarlo como aplicación, abre el menú del navegador (⋮) y elige ", el("b", { textContent: "Instalar aplicación" }), " o ", el("b", { textContent: "Añadir a pantalla de inicio" }), "."));
  }
  const fila = el("div", { className: "fila" });
  if (puedeFS && !comoApp()) fila.append(pulsa(enFS() ? "Salir de pantalla completa" : "Pantalla completa", () => { cierraHoja(); cambiaPantalla(); }));
  if (instala) fila.append(pulsa("Instalar aplicación", async () => { const q = instala; instala = null; cierraHoja(); try { await q.prompt(); } catch (err) { /* ya usado */ } pintaPantalla(); }));
  if (fila.children.length) cuerpo.append(fila);
}
bPantalla.addEventListener("click", cambiaPantalla); $("bApp").addEventListener("click", abreApp);
for (const n of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(n, pintaPantalla);
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); instala = e; if (hojaViva === "app") abreApp(); });
window.addEventListener("appinstalled", () => { instala = null; pintaPantalla(); if (hojaViva === "app") cierraHoja(); });
pintaPantalla();
// Servicio mínimo para poder instalarla (sw.js): pide siempre a la red y solo tira de lo guardado si no hay conexión, así no se queda pegada una versión vieja.
if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register("sw.js").catch((err) => console.warn("Mando: sin servicio de aplicación", err));

// Si algo del mando falla, se dice en pantalla (en un móvil no hay consola donde mirarlo): así se puede contar qué pone.
{ let caja = null, n = 0; const di = (tx) => { if (++n > 3) return; if (!caja) { caja = document.createElement("div"); caja.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:99;padding:8px 10px;border-radius:10px;background:rgba(120,20,20,.94);color:#fff;font:12px/1.35 system-ui,sans-serif;white-space:pre-wrap"; caja.addEventListener("click", () => { caja.remove(); caja = null; }); document.body.appendChild(caja); } caja.textContent = (caja.textContent ? caja.textContent + "\n" : "Fallo del mando (toca para quitarlo):\n") + tx; };
  window.addEventListener("error", (e) => di(String(e.message || e.error || "error") + (e.lineno ? " · línea " + e.lineno + ":" + e.colno : "")));
  window.addEventListener("unhandledrejection", (e) => di(String((e.reason && e.reason.message) || e.reason || "promesa rechazada"))); }

if (sala.length < 8) pideCodigo(); else inicia();

// Sin código en la dirección (la aplicación abierta desde su icono, o la página abierta a mano): se escribe o se pega, o se vuelve a la última pantalla.
function pideCodigo() {
  document.body.classList.add("sinSala"); $("entrada").hidden = false; $("aviso").hidden = true;
  const campo = $("codigo"), pista = $("entradaPista"), ult = ultimaSala();
  const va = (s, v) => { location.search = "?sala=" + s + (v === "bc" ? "&via=bc" : ""); };
  const entra = () => {
    if (saltaAOtroMando(campo.value)) return;
    const q = salaDe(campo.value);
    if (q.sala.length < 8) { pista.textContent = campo.value.trim() ? "Ese código no vale: son 12 letras y cifras (o el enlace entero, con «sala=»)." : "Escribe o pega el código."; campo.focus(); return; }
    va(q.sala, q.via || (via === "bc" ? "bc" : ""));
  };
  $("bEntra").addEventListener("click", entra); campo.addEventListener("keydown", (e) => { if (e.key === "Enter") entra(); }); campo.addEventListener("input", () => { pista.textContent = ""; });
  if (navigator.clipboard && navigator.clipboard.readText) {         // "Pegar": lee el portapapeles (el navegador pide permiso) y, si trae un código o un enlace buenos, conecta
    const bPega = $("bPega"); bPega.hidden = false;
    bPega.addEventListener("click", async () => { try { const t = await navigator.clipboard.readText(); if (t) { campo.value = t.trim().slice(0, 300); if (saltaAOtroMando(t)) return; if (salaDe(t).sala.length >= 8) entra(); else pista.textContent = "Lo copiado no es un código ni un enlace del mando."; } } catch (err) { pista.textContent = "El navegador no deja leer lo copiado: pégalo a mano en la casilla."; campo.focus(); } });
  }
  // "Escanear el QR": abre la cámara de atrás y, en cuanto ve el QR del visor, conecta. Lo lee el propio navegador (BarcodeDetector: Chrome y derivados en Android);
  // donde no lo trae (iPhone), el botón no sale: allí la cámara del teléfono ya lee el QR y abre esta página enlazada.
  if ("BarcodeDetector" in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    const bEsc = $("bEscanea"), caja = $("escaner"), video = caja.querySelector("video"); let flujo = null, tLee = 0;
    const cierra = () => { clearTimeout(tLee); if (flujo) { for (const p of flujo.getTracks()) p.stop(); flujo = null; } video.srcObject = null; caja.hidden = true; };
    bEsc.hidden = false; $("bEscCierra").addEventListener("click", cierra);
    bEsc.addEventListener("click", async () => {
      pista.textContent = "";
      try {
        const lector = new window.BarcodeDetector({ formats: ["qr_code"] });
        flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
        video.srcObject = flujo; caja.hidden = false; await video.play();
        const lee = async () => {
          if (!flujo) return;
          try { for (const c of await lector.detect(video)) { if (saltaAOtroMando(c.rawValue)) { cierra(); return; } const q = salaDe(c.rawValue); if (q.sala.length >= 8) { cierra(); va(q.sala, q.via || (via === "bc" ? "bc" : "")); return; } } } catch (err) { /* fotograma sin leer: se prueba el siguiente */ }
          tLee = setTimeout(lee, 160);
        };
        lee();
      } catch (err) { cierra(); pista.textContent = err && err.name === "NotAllowedError" ? "Sin permiso para usar la cámara: dáselo en el navegador, o escribe el código." : "No se ha podido abrir la cámara: escribe el código."; }
    });
  }
  if (ult) { const b = $("bUltima"); b.hidden = false; b.append("Volver a la última pantalla: ", el("b", { textContent: salaBonita(ult.sala) })); b.addEventListener("click", () => va(ult.sala, ult.via || (via === "bc" ? "bc" : ""))); }
}

function inicia() {
  const AJ0 = { brillo: 1, niebla: 1, farolas: 1, sol: 1 };          // ajustes del ambiente: 1 = como viene
  const S = { esc: "", iVar: 0, dur: 1, vel: 1, modo: "libre", lado: "", mirar: "", espejo: "", espejos: [], sel: "", amb: "dia", cal: "auto", actores: [], de: {}, zonas: true, rutas: false, nombres: true, des: {},
    marc: [], bucle: "no", tramo: null, fotos: [], aj: { ...AJ0 }, reglas: [], frenos: [],
    R: 20, R0: 12, lim: { polMin: 0.02, polMax: 1.54, rMin: 2.5, rMax: 420 }, rotulo: "", rotMal: false, res: "", resMal: false, marcas: [], choque: -1, favs: null, golpe: null, mia: null, vent: null, metros: "", fijos: [], suelo: "", titulo: "", norma: "", fuente: "", frente: 0 };
  const cam = { az: 0.6, pol: 0.9, r: 80, tx: 0, tz: 0 }, T = { x: 0, s: 0, dur: 1, play: false }, pos = new Map();      // pos: vehículo -> [id, x, z, giro, y lo mismo del remolque]
  let permisos = [], soloPerm = false, avisoP = "", cat = [], grupos = [], fams = [], enlazado = false, fase = "buscando", textoEstado = "Buscando la pantalla…", versionVisor = VERSION_MANDO, ida = 0, miaCam = 0, mapa = null, mapaL = null, losa = null, mapaZ = null, mapaFondo = "", avisado = false;
  const ecos = new Map(); let nPing = 0;
  const elEstado = $("estado"), dentro = () => S.modo === "dentro" || S.modo === "retro", escena = () => cat.find((e) => e.id === S.esc);      // por los retrovisores también se va dentro: los gestos giran la cabeza
  const ZONA = { directo: "#2e9d57", espejo: "#3a6fd8", ciego: "#c63b3b", tapado: "#7c838d" };      // cómo ve el conductor elegido a cada vehículo (los colores del visor)
  const coma = (x, n) => (+x || 0).toFixed(n).replace(".", ",");
  const texto = (x) => (typeof x === "string" ? x : ""), num = (x, d) => (Number.isFinite(+x) ? +x : d);
  // Cómo se nombra una escena: su número dentro del grupo y su nombre corto (los códigos tipo "G-12" solo salen, pequeños, en la lista).
  const nomEsc = (e) => (e ? (e.n ? e.n + " · " : "") + (e.corto || e.titulo || e.id || "") : "");
  const actor = (id) => S.actores.find((a) => a.id === id);
  // Lo que tiene puesto cada vehículo (luces, señales, zonas, trayectoria, nombre). Con "todos": puesto si lo tienen todos.
  let quien = "todos";                                               // para quién son las casillas de «Luces» y de «Zonas de visión»: "todos" o un vehículo
  const tiene = (k, id) => (id === "todos" ? S.actores.length > 0 && S.actores[k === "zonas" ? "some" : "every"]((a) => !!cosa(S.de[a.id])[k]) : !!cosa(S.de[id])[k]);

  // ---------- Enlace ----------
  // «Solo pantalla» o normal: lo elegido al leer el QR (mando.html) se pide al enlazar, y también si la pantalla se recarga.
  let tLimpia = 0; const ponLimpia = (si) => { try { sessionStorage.setItem("mandovial.limpia", si ? "1" : "0"); } catch (err) { /* sin almacén: vale para ahora */ } tLimpia = performance.now(); canal.manda({ t: "limpia", v: si }); };
  const limpiaPide = () => { let q = null; try { q = sessionStorage.getItem("mandovial.limpia"); } catch (err) { /* sin almacén */ } tLimpia = performance.now(); if (q !== null) canal.manda({ t: "limpia", v: q === "1" }); };
  // marco: este mando va dentro de la propia pantalla (marco.js). «menu», en un ordenador: solo los botones de esquina y lo que abren.
  const MARCO = new URLSearchParams(location.search).get("marco") || ""; if (MARCO === "menu") document.body.classList.add("marcoMenu");
  const aparatos = creaPanel({ lista: () => S.aps, pon: (id, p) => canal.manda({ t: "rol", id, p }), masUno: () => canal.manda({ t: "qr" }) });
  let canal = null;                                                  // se abre al final, cuando todo lo demás está listo
  function alEstado(texto, si, f) {
    enlazado = si; fase = f; textoEstado = texto; document.body.classList.toggle("sinEnlace", !si);
    if (si) { canal.manda({ t: "hola", v: VERSION, d: 1, app: "vial", vm: VERSION_MANDO, ap: yoSoy() }); if (!MARCO) { luz(); guardaSala(); limpiaPide(); } } else ida = 0;
    pintaEstado(); botones(); pinta();
  }
  function pintaEstado() {
    elEstado.textContent = enlazado ? "Enlazado" + (ida && innerWidth > innerHeight ? " · " + ida.toFixed(ida < 10 ? 1 : 0).replace(".", ",") + " ms" : "") : fase === "fuera" ? "Sin mando" : "Sin enlace"; elEstado.classList.toggle("si", enlazado);
    $("aviso").hidden = enlazado; $("avisoTexto").textContent = textoEstado; $("bRetoma").hidden = fase !== "fuera" && fase !== "sinpaso"; $("bRetoma").textContent = fase === "fuera" ? "Tomar el mando" : "Probar otra vez"; $("aviso").classList.toggle("redes", fase === "sinpaso");
    $("avisoMas").textContent = fase === "sinpaso" ? "Pon los dos en la misma wifi: en cuanto lo estén, enlaza solo. Si en el aula no hay wifi para el teléfono, comparte la conexión del teléfono y conecta el ordenador a ella. (Si ya están en la misma, esa wifi no deja que los aparatos se hablen: usa la del teléfono.)" : fase === "nohay" ? "Comprueba que el visor sigue abierto en el ordenador y que el código es " + salaBonita(sala) + "." : fase === "fuera" ? "" : fase === "error" ? "Hace falta internet en el móvil y en el ordenador para enlazarlos." : "Código " + salaBonita(sala);
  }
  $("bRetoma").addEventListener("click", () => canal.retoma());
  const otroCodigo = () => { location.href = location.pathname + (via === "bc" ? "?via=bc" : ""); };      // vuelve a la pantalla de escribir el código
  $("bOtro").addEventListener("click", otroCodigo);
  setInterval(() => {
    if (!canal) return; if (!canal.enlazado()) { if (via === "bc") canal.manda({ t: "hola", v: VERSION, d: 1, app: "vial", vm: VERSION_MANDO }); return; }
    const n = ++nPing; ecos.set(n, performance.now()); canal.manda({ t: "ping", n }, true); if (ecos.size > 20) ecos.delete(ecos.keys().next().value);
  }, 1000);
  // Que el móvil no apague la pantalla mientras el mando está abierto (si se bloquea, el enlace cae y hay que esperar a que vuelva).
  let cerrojo = null; const luz = async () => { try { if (navigator.wakeLock && document.visibilityState === "visible" && (!cerrojo || cerrojo.released)) cerrojo = await navigator.wakeLock.request("screen"); } catch (err) { /* el navegador no deja: no pasa nada */ } };
  document.addEventListener("visibilitychange", () => { if (enlazado) luz(); pinta(); });

  const lista = (x) => (Array.isArray(x) ? x : []), cosa = (x) => (x && typeof x === "object" ? x : {});
  // LA MISMA APLICACIÓN PARA LOS DOS VISORES. Si la pantalla enlazada resulta ser la del otro visor (BMW, flycase), se abre SU mando aquí dentro,
  // a pantalla entera, con su menú, y este se retira. Al revés lo hace el otro mando cuando el visor de educación vial le dice dónde está el suyo
  // (campo "mando" del estado). Solo entre páginas de esta misma web.
  const OTRO_MANDO = /\.github\.io$/.test(location.hostname) ? "/visor3d-bmw-687ff9a0/mando/mando.html" : "../mando/mando.html";
  let otroAbierto = false;
  function abreOtroMando(dir) {
    if (otroAbierto) return; let u; try { u = new URL(dir || OTRO_MANDO, location.href); } catch (err) { return; }
    if (u.origin !== location.origin || u.pathname === location.pathname) return;
    const cola = "?sala=" + sala + (via === "bc" ? "&via=bc" : "");
    if (window.top !== window) { try { window.top.location.replace(window.top.location.pathname + cola + "&v=" + Date.now()); } catch (err) { /* marco ajeno */ } return; }      // ya voy dentro del otro mando: que vuelva a ser él
    otroAbierto = true; try { canal.cierra(); } catch (err) { /* ya estaba cerrado */ }
    u.search = cola + "&v=" + Date.now();
    const f = el("iframe", { src: u.href, allow: "camera; fullscreen; screen-wake-lock; clipboard-read; clipboard-write; geolocation", title: "Mando" });
    f.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#14171a"; document.body.append(f);
  }
  function recibe(m) {
    if (!m || typeof m.t !== "string") return;
    if (m.t === "estado" && m.esc === undefined && (m.puede || m.obj)) { abreOtroMando(); return; }      // es el visor del BMW o el del flycase
    if (m.t === "pong") { const t0 = ecos.get(m.n); if (t0) { ida = performance.now() - t0; ecos.delete(m.n); pintaEstado(); } return; }
    if (m.t === "papel") { if (window.papelAutoescuela) window.papelAutoescuela(m.p); return; }      // desde otro aparato me han cambiado el papel
    if (m.t === "cat") {
      if (!MARCO) limpiaPide();      // la pantalla acaba de llegar o se ha recargado: que vuelva a estar como se eligió
      cat = lista(m.escenas).filter((e) => e && typeof e === "object" && Array.isArray(e.variantes)); grupos = lista(m.grupos).filter((q) => q && typeof q === "object"); fams = lista(m.familias).filter((q) => q && typeof q.id === "string"); senF = lista(m.senales).filter(Array.isArray); permisos = lista(m.permisos).filter((q) => q && typeof q === "object" && typeof q.id === "string"); versionVisor = m.v; nCat++; pintaNombre();
      if (m.v > VERSION_MANDO && window.top === window) {      // la pantalla es más nueva: este programa se vuelve a cargar solo, una vez por versión, sin perder el enlace
        let ya = true; try { ya = sessionStorage.getItem("mandovial.sube") === String(m.v); sessionStorage.setItem("mandovial.sube", String(m.v)); } catch (err) { /* sin almacén: no se intenta */ }
        if (!ya) { tostada("Poniendo el mando al día…", "", 4000); location.replace(location.pathname + "?sala=" + sala + (via === "bc" ? "&via=bc" : "") + "&v=" + m.v); return; }
      }
      if (m.v !== VERSION_MANDO && !avisado) { avisado = true; tostada("El visor y este mando son de versiones distintas. Si algo no responde: Menú › Pantalla › Recargar.", "no", 9000); }
      if (hojaViva === "escenas") refrescaEscenas(); if (fan && !fan.gesto && !fan.izq) cierraFan(); botones(); return;
    }
    if (m.t === "modosLista") { modos.lista(m); return; }
    if (m.t === "senLista") { senL = lista(m.l).map((f) => lista(f).filter((q) => Array.isArray(q) && typeof q[0] === "string").map((q) => [q[0], texto(q[1])])); if (hojaViva === "senales") pintaSenales(); if (fan && fan.fSen != null && !fan.gesto) { fan.items = itemsFam(fan.fSen); fan.sobre = -1; pintaFan(); } return; }
    if (m.t === "lb") { conduzco.dato(m); return; }
    if (m.t === "tallerLista") { hojaT.lista(m); return; }
    if (m.t === "senFicha") { if (hojaViva === "senFicha" && m.f && m.f.cod === senPide) pintaFicha(m.f); return; }
    if (m.t === "t") { T.x = +m.x || 0; T.s = +m.s || 0; T.dur = +m.dur || 1; const p = !!m.play; if (p !== T.play) { T.play = p; botones(); } pintaTiempo(); return; }
    if (m.t === "pos") { mueve(m); if (typeof m.fr === "number") S.frente = m.fr; pinta(); return; }
    if (m.t === "cam") { if (!arB && performance.now() > miaCam) { cam.az = +m.az || 0; cam.pol = +m.pol || 0; cam.r = +m.r || 1; } cam.tx = +m.tx || 0; cam.tz = +m.tz || 0; pinta(); return; }
    if (m.t === "mapa") {
      const pon = (q, L) => { const l = +m.lado || 0; if (!mapa) ajusta = true; mapa = q; mapaL = L; losa = null; mapaZ = m.an > 0 && m.al > 0 ? [+m.x0, +m.z0, +m.an, +m.al] : [-l / 2, -l / 2, l, l]; mapaFondo = /^(rgb\([\d,]+\)|#[0-9a-f]{6})$/.test(m.fondo) ? m.fondo : ""; pinta(); };      // entre «Bien» y «Mal» el plano se queda como estaba
      if (m.lin && m.an > 0 && m.al > 0) { try { const L = preparaLineas(m.lin); if (L) pon(nivelesDe(mapaEntero(L, m)), L); } catch (err) { console.warn("Mando: el plano no se ha podido dibujar", err); } }      // en líneas (visor de la versión 10 en adelante)
      else if (typeof m.url === "string" && m.url.startsWith("data:image/")) { const im = new Image(); im.onload = () => pon(nivelesDe(im), null); im.src = m.url; }      // en foto
      return;
    }
    if (m.t === "estado") {
      if (!MARCO && (m.limpia === 0 || m.limpia === 1) && performance.now() - tLimpia > 3000) try { sessionStorage.setItem("mandovial.limpia", String(m.limpia)); } catch (err) { /* sin almacén */ }      // cambiado en la propia pantalla: se respeta
      const antes = S.esc, frente = S.frente;
      S.modos = null; S.libre = undefined; Object.assign(S, m, { frente, casas: m.casas, actores: lista(m.actores).filter((a) => a && typeof a === "object"), marcas: lista(m.marcas), de: cosa(m.de), des: cosa(m.des), lim: m.lim && typeof m.lim === "object" ? m.lim : S.lim,
        lado: texto(m.lado), mirar: texto(m.mirar), espejo: texto(m.espejo), espejos: lista(m.espejos), regula: Array.isArray(m.regula) ? m.regula : null, marc: lista(m.marc), bucle: texto(m.bucle) || "no", tramo: Array.isArray(m.tramo) && m.tramo.length >= 2 ? m.tramo : null,
        fotos: lista(m.fotos), aj: { ...AJ0, ...cosa(m.aj) }, hora: texto(m.hora), tiempo: cosa(m.tiempo), cristal: m.cristal && typeof m.cristal === "object" ? m.cristal : null, visera: m.visera && typeof m.visera === "object" ? m.visera : null, suelo: typeof m.suelo === "string" ? m.suelo.slice(0, 80) : "", aviso: m.aviso ? 1 : 0, ocl: m.ocl, reglas: lista(m.reglas), frenos: lista(m.frenos).filter((f) => f && typeof f === "object"), rotulo: texto(m.rotulo), res: texto(m.res),
        clase: m.clase && typeof m.clase === "object" ? m.clase : null, favs: Array.isArray(m.favs) ? m.favs : null, golpe: m.golpe && typeof m.golpe === "object" && m.golpe.a && m.golpe.b ? m.golpe : null,
        mia: Array.isArray(m.mia) ? m.mia : null, vent: Array.isArray(m.vent) ? m.vent : null, metros: texto(m.metros), fijos: lista(m.fijos), suelo: texto(m.suelo), sen: m.sen && typeof m.sen === "object" && typeof m.sen.cod === "string" ? m.sen : null, enEsc: lista(m.enEsc).filter((q) => Array.isArray(q) && typeof q[0] === "string"), volver: m.volver ? 1 : 0, tes: typeof m.tes === "string" ? m.tes : null, tesV: m.tesV ? 1 : 0, comp: m.comp && typeof m.comp === "object" ? m.comp : null, rec: m.rec && typeof m.rec === "object" ? m.rec : null });      // un visor antiguo no los manda: null, y no se enseñan
      if (S.esc !== antes) { mapa = mapaL = losa = null; cola = null; aMano = false; ajusta = true; midiendo = null; sigueV = S.suelo === "tramo"; vistaLista = false; apuntaReciente(S.esc);      // en una carretera se corren cientos de metros: el plano sigue al vehículo
        if (hojaViva === "desf") abreDesf(); else if (hojaViva === "nombres") abreNombres(); }      // otra escena: otro plano
      if (quien !== "todos" && !actor(quien)) quien = "todos";
      S.ta = m.ta && typeof m.ta === "object" ? m.ta : null; S.rx = m.rx; S.hayTa = m.hayTa; hojaT.refresca();
      S.permiso = texto(m.permiso); S.permisoNo = texto(m.permisoNo); { const k = S.permisoNo && S.permiso !== "B" ? S.permiso + S.esc : ""; if (k !== avisoP) { avisoP = k; if (k) tostada(S.permisoNo + " Se ve con su vehículo de siempre.", "", 5000); } }
      conduzco.pon(m.libre === 1);
      pintaNombre(); avisaInfo(); pintaSenal(); refrescaEnEsc();
      pintaMarcas(); pintaMitades(); botones(); rehaceFan();
      if (hojaViva === "info") abreInfo(); else if (hojaViva === "norma") abreNorma(); else if (hojaViva === "escenas") refrescaEscenas(); else if (hojaViva === "aj") refrescaAjustes(); else if (hojaViva === "ojos") refrescaOjos(); else if (hojaViva === "tiempo") refrescaTiempo(); else if (hojaViva === "luna") refrescaLuna(); else if (hojaViva === "golpe") refrescaGolpe(); else if (hojaViva === "recon") refrescaRecon();
      modos.refresca();
      pinta();
    }
  }

  // La cabecera: el nombre de la escena (número y nombre corto) y, a su lado, la «i». El texto de lo que pasa en cada instante ya no va en pantalla:
  // sale al tocar la «i», que da un latido corto cada vez que el texto cambia.
  const bInfo = $("bInfo"); let rotVisto = "", tLate = 0;
  function pintaNombre() { $("nombre").textContent = S.ta ? "Taller: " + texto(S.ta.t) : S.esc ? nomEsc(escena()) || S.titulo || S.esc : ""; }
  function avisaInfo() {
    bInfo.hidden = !S.esc; bInfo.classList.toggle("mal", !!S.rotMal); if (S.rotulo === rotVisto) return; rotVisto = S.rotulo;
    if (S.rotulo && hojaViva !== "info") { bInfo.classList.remove("late"); void bInfo.offsetWidth; bInfo.classList.add("late"); clearTimeout(tLate); tLate = setTimeout(() => bInfo.classList.remove("late"), 1500); }      // el latido dura poco más de un segundo
  }
  bInfo.addEventListener("animationend", () => bInfo.classList.remove("late")); bInfo.addEventListener("click", () => abreInfo());

  // Mandar poco: lo que se arrastra sale como mucho una vez cada 16 ms, y solo el último valor (por el canal rápido).
  // Al soltar, el último valor sale en el acto y por el canal seguro (.ya), para que el visor acabe justo donde se soltó.
  const grifo = (hace) => { let ult = 0, pend = 0; const f = () => { const a = performance.now(); if (a - ult >= 16) { ult = a; hace(false); } else if (!pend) pend = setTimeout(() => { pend = 0; ult = performance.now(); hace(false); }, 16 - (a - ult)); }; f.ya = () => { clearTimeout(pend); pend = 0; ult = performance.now(); hace(true); }; return f; };
  const mandaCam = grifo((fin) => { miaCam = performance.now() + 350; canal.manda({ t: "cam", az: +cam.az.toFixed(4), pol: +cam.pol.toFixed(4), r: +cam.r.toFixed(2) }, !fin); });
  // Desde dentro del vehículo no hay cámara que girar alrededor de nada: lo que se gira es la cabeza. Se manda lo girado desde el último envío.
  let cab = [0, 0]; const mandaCabeza = grifo(() => { if (cab[0] || cab[1]) { canal.manda({ t: "cabeza", dx: +cab[0].toFixed(4), dy: +cab[1].toFixed(4) }); cab = [0, 0]; } });
  // Girar la vista: dx y dy en "alturas de pantalla" (arrastrar de arriba abajo del todo = 1).
  const gira = (dx, dy) => { if (dentro()) { cab[0] += dx; cab[1] += dy; mandaCabeza(); return; } cam.az -= dx * 2.6; cam.pol = entre(cam.pol - dy * 2.6, S.lim.polMin, S.lim.polMax); mandaCam(); pinta(); };
  // Acercar y alejar: f > 1 aleja. Desde dentro cambia cuánto abarca la mirada.
  const zoomPor = (f) => { if (dentro()) { canal.manda({ t: "zoom", f: +(1 / f).toFixed(4) }); return; } cam.r = entre(cam.r * f, S.lim.rMin, S.lim.rMax); mandaCam(); pinta(); };
  const sueltaVista = () => { if (dentro()) mandaCabeza.ya(); else mandaCam.ya(); };

  // ---------- Plano: la glorieta desde arriba (norte arriba), con cada vehículo donde está ahora ----------
  const lz = $("lz"), g = lz.getContext("2d");
  let esc = 3, cx = 0, cz = 0, vistaLista = false, aMano = false, ajusta = true, sigueV = false, arr = null; const dedosP = new Map();      // esc: píxeles por metro; (cx, cz): el punto del suelo que cae en el centro
  const ESC_MIN = 0.5 * dpr, ESC_MAX = 150 * dpr;                    // lo más lejos y lo más cerca que deja el plano (150 px por metro: un coche llena la pantalla; antes 60)
  let midiendo = null;                                               // «Medir entre dos puntos»: { a } mientras se esperan los dos toques sobre el plano
  // El dibujo del suelo llega grande (hasta 1600 px de lado). Para que no se emborrone al encogerlo se guardan copias a la mitad, a la cuarta parte…
  // y se pinta siempre con la que más se parece al tamaño de pantalla (la grande, al acercarse).
  function nivelesDe(im) {
    const niv = [im]; let w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, de = im;
    try { while (Math.max(w, h) > 480 && niv.length < 4) { w = Math.round(w / 2); h = Math.round(h / 2); const c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d"); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = "high"; q.drawImage(de, 0, 0, w, h); niv.push(c); de = c; } } catch (err) { /* sin copias: se pinta con la grande */ }
    return niv;
  }
  // El plano en líneas. Entero, a poca escala, se dibuja una vez al llegar (sirve de fondo y para verlo de lejos). Encima va la «losa»: el trozo que se está
  // viendo, con algo de margen, trazado a la escala justa de la pantalla; por eso las líneas salen nítidas se acerque lo que se acerque.
  function mapaEntero(L, m) { const k = Math.min(9, 4096 / m.an, 4096 / m.al, Math.sqrt(2.6e6 / (m.an * m.al))), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(m.an * k)); c.height = Math.max(1, Math.round(m.al * k)); const q = c.getContext("2d"); if (m.fondo) { q.fillStyle = m.fondo; q.fillRect(0, 0, c.width, c.height); } pintaLineas(q, L, k, +m.x0, +m.z0, c.width, c.height, 1.2); return c; }
  let tLosa = 0, msLosa = 0, lzLosa = null; const vaLosa = (l, W, H) => l && l.esc === esc && l.L === mapaL && cx - W / 2 / esc >= l.x0 - 0.01 && cz - H / 2 / esc >= l.z0 - 0.01 && cx + W / 2 / esc <= l.x0 + l.W / esc + 0.01 && cz + H / 2 / esc <= l.z0 + l.H / esc + 0.01;
  function haceLosa(W, H) {
    const t0 = performance.now(), mg = Math.min(0.3, Math.max(0, (Math.sqrt(5.5e6 / (W * H)) - 1) / 2)), w = Math.round(W * (1 + 2 * mg)), h = Math.round(H * (1 + 2 * mg)), x0 = cx - w / 2 / esc, z0 = cz - h / 2 / esc;
    const c = lzLosa || (lzLosa = document.createElement("canvas")); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const q = c.getContext("2d", { alpha: false });
    q.fillStyle = mapaFondo || "#5a5e63"; q.fillRect(0, 0, w, h); const [mx, mz, mW, mH] = mapaZ; q.save(); q.beginPath(); q.rect((mx - x0) * esc, (mz - z0) * esc, mW * esc, mH * esc); q.clip(); pintaLineas(q, mapaL, esc, x0, z0, w, h); q.restore();
    losa = { L: mapaL, c, esc, x0, z0, W: w, H: h }; msLosa = performance.now() - t0;
  }
  // Mientras se acerca o se arrastra con los dedos se estira la losa que haya, si trazarla cuesta (teléfonos justos), y se vuelve a trazar en cuanto el gesto da un respiro.
  function pintaLosa(W, H) {
    if (!vaLosa(losa, W, H)) { const moviendo = !!arr || ajusta; clearTimeout(tLosa); if (!moviendo || msLosa < 7) haceLosa(W, H); else tLosa = setTimeout(() => { if (mapaL && !vaLosa(losa, lz.width, lz.height)) { haceLosa(lz.width, lz.height); pinta(); } }, 90); }
    if (!losa || losa.L !== mapaL) return; const k = esc / losa.esc, x = px(losa.x0), y = pz(losa.z0); if (k === 1) g.drawImage(losa.c, Math.round(x), Math.round(y)); else g.drawImage(losa.c, x, y, losa.W * k, losa.H * k);
  }
  // Entre dos mensajes de la pantalla (unos doce por segundo) cada uno sigue con la velocidad que llevaba: así en el plano van seguidos y no a saltos.
  let cola = null, tMov = 0, sigueAnim = false;
  const PASO_MAX = 0.3;      // segundos, como mucho, que se adelanta sin noticias
  function mueve(m) {
    const a = performance.now(), l = new Map(); for (const q of lista(m.l)) if (Array.isArray(q)) l.set(q[0], q);
    const s = +m.s, ds = cola && Number.isFinite(s) ? s - cola.s : 0, va = T.play && ds > 0.004 && ds < 0.6, vel = new Map(), giro = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    if (va) for (const [id, q] of l) { const p = cola.l.get(id); if (p && p.length === q.length) vel.set(id, q.map((x, i) => (i ? (i === 3 || i === 6 ? giro(x - p[i]) : x - p[i]) / ds : 0))); }
    const ex = cosa(m.ex), vt = va && cola.ex.tren && ex.tren && cola.ex.tren.length === ex.tren.length ? ex.tren.map((q, i) => [(q[0] - cola.ex.tren[i][0]) / ds, (q[1] - cola.ex.tren[i][1]) / ds]) : null;
    cola = { l, s, ex, vel, vt, a, va }; tMov = va ? S.vel || 1 : 0; coloca(0); if (va && !sigueAnim) { sigueAnim = true; requestAnimationFrame(anda); }
  }
  let ex = {}; function coloca(d) {
    if (d <= 0 || pos.size !== cola.l.size) { pos.clear(); for (const [id, q] of cola.l) pos.set(id, q); ex = cola.ex; if (d <= 0) return; }
    for (const [id, q] of cola.l) { const w = cola.vel.get(id); if (w) pos.set(id, q.map((x, i) => (i ? x + w[i] * d : x))); }
    if (cola.vt) ex = { ...cola.ex, tren: cola.ex.tren.map((q, i) => [q[0] + cola.vt[i][0] * d, q[1] + cola.vt[i][1] * d, ...q.slice(2)]) };
  }
  function anda() { if (!cola || !cola.va || !T.play || document.hidden) { sigueAnim = false; return; } const d = (performance.now() - cola.a) / 1000; if (d < PASO_MAX) { coloca(d * tMov); pinta(); } requestAnimationFrame(anda); }
  const px = (x) => lz.width / 2 + (x - cx) * esc, pz = (z) => lz.height / 2 + (z - cz) * esc;
  const aMetros = (x, y) => { const r = lz.getBoundingClientRect(); return [cx + ((x - r.left) * dpr - lz.width / 2) / esc, cz + ((y - r.top) * dpr - lz.height / 2) / esc]; };
  const pie = () => { const r = lz.getBoundingClientRect(), t = $("pista").getBoundingClientRect().top; return entre((r.bottom - t + (document.body.classList.contains("planoGrande") ? 6 : 0)) * dpr, 0, lz.height * 0.45); };      // lo que tapa, abajo, la barra del tiempo
  function encuadre() {                                              // lo que tiene que caber: la glorieta con el arranque de sus calles, o el vehículo elegido y lo que tiene alrededor
    const W = lz.width, H = lz.height - pie(), q = sigueV && pos.get(S.sel), via = S.suelo === "tramo";
    if (via && !q && mapaZ) { const e = Math.max(W / mapaZ[2], 0.35 * dpr); return { esc: e, cx: mapaZ[0] + mapaZ[2] / 2, cz: mapaZ[1] + mapaZ[3] / 2 + pie() / 2 / e }; }      // la carretera entera, de lado a lado
    const m = q ? (via ? 24 : 32) : S.R + 34, e = Math.min(W, H) / (2 * m), ad = q && via ? Math.min(W, H) / e * 0.22 : 0;      // en carretera se deja más sitio por delante
    return { esc: e, cx: q ? q[1] + Math.cos(q[3]) * ad : 0, cz: (q ? q[2] - Math.sin(q[3]) * ad : 0) + pie() / 2 / e };
  }
  const redondo = (x, y, w, h, r) => { if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  // ---------- Cada vehículo con su forma, vista desde arriba ----------
  // Se dibuja aquí con lo que ya llega (tipo, largo, ancho y color): por el cable no va nada más. En metros, con el morro hacia +x; «s» son los píxeles por metro.
  const FORMAS = [[/^turismo/i, "coche"], [/polic/i, "policia"], [/ambulan/i, "ambulancia"], [/bombero/i, "bomberos"], [/tractor/i, "tractor"], [/sidecar/i, "sidecar"], [/^autob/i, "bus"], [/^cami/i, "camion"], [/^furgo/i, "furgo"], [/patinete/i, "patinete"], [/^cicl|^bici/i, "bici"], [/^moto/i, "moto"], [/silla/i, "silla"], [/^peat.*perro/i, "paseo"], [/jinete|caballo/i, "jinete"], [/ciervo/i, "ciervo"], [/vaca/i, "vaca"], [/oveja/i, "oveja"]];
  const formaDe = (a) => { const t = texto(a.tipo), f = FORMAS.find(([r]) => r.test(t)); return f ? f[1] : a.cl === "persona" ? "persona" : a.cl === "animal" ? "animal" : a.cl === "dosRuedas" ? "moto" : "coche"; };
  const LUNA = "#16202a", GOMA = "#15181b", PIEL = "#e2b48c", CLARO = "rgba(255,255,255,0.2)", TELA = "#2b3138";
  const poli = (...l) => { g.beginPath(); for (let i = 0; i < l.length; i += 2) if (i) g.lineTo(l[i], l[i + 1]); else g.moveTo(l[i], l[i + 1]); g.closePath(); }, llena = (c) => { g.fillStyle = c; g.fill(); };
  const barra4 = (x, y, w, h, c, r) => { g.beginPath(); redondo(x, y, w, h, r || 0); llena(c); }, disco = (x, y, r, c, r2, gi) => { g.beginPath(); g.ellipse(x, y, r, r2 || r, gi || 0, 0, 7); llena(c); }, raya4 = (an, c, ...l) => { g.beginPath(); for (let i = 0; i < l.length; i += 2) if (i) g.lineTo(l[i], l[i + 1]); else g.moveTo(l[i], l[i + 1]); g.lineWidth = an; g.strokeStyle = c; g.stroke(); };
  const persona4 = (x, y, r, col, casco) => { disco(x, y, r * 0.5, col, r); g.lineWidth = r * 0.12; g.strokeStyle = "rgba(15,18,21,0.7)"; g.stroke(); disco(x + r * 0.12, y, r * 0.44, casco || "#3b2a20"); };      // hombros, a lo ancho, y cabeza
  function carro(f, L, A, col, borde, an, s) {                       // los de cuatro ruedas o más
    const h = L / 2, m = A / 2, det = L * s > 30 * dpr, caja4 = f === "bus" || f === "camion" || f === "bomberos" || f === "furgo" || f === "ambulancia";
    if (det) for (const y of [-1, 1]) { const xe = caja4 ? h - Math.min(1.1, L * 0.16) : L * 0.13; poli(xe, y * m * 0.96, xe - 0.2, y * m * 0.96, xe - 0.26, y * (m + 0.2), xe - 0.06, y * (m + 0.2)); llena(GOMA); }      // espejos
    g.beginPath(); if (caja4) redondo(-h, -m, L, A, Math.min(0.3, A * 0.14)); else { g.moveTo(-h + 0.35, -m); g.lineTo(h - 0.95, -m); g.quadraticCurveTo(h - 0.1, -m * 0.94, h, -m * 0.42); g.quadraticCurveTo(h + 0.02, 0, h, m * 0.42); g.quadraticCurveTo(h - 0.1, m * 0.94, h - 0.95, m); g.lineTo(-h + 0.35, m); g.quadraticCurveTo(-h, m * 0.95, -h, m * 0.55); g.lineTo(-h, -m * 0.55); g.quadraticCurveTo(-h, -m * 0.95, -h + 0.35, -m); }
    g.closePath(); llena(col); g.lineWidth = an / s; g.strokeStyle = borde; g.lineJoin = "round"; g.stroke();
    const luna = (x0, x1, a0, a1) => { poli(x0, -m * a0, x0, m * a0, x1, m * a1, x1, -m * a1); llena(LUNA); };
    if (f === "bus") {
      luna(h - 0.1, h - 0.75, 0.86, 0.9); luna(-h + 0.12, -h + 0.45, 0.7, 0.74); if (!det) return;
      for (const y of [-1, 1]) for (let x = -h + 0.7; x < h - 1.9; x += 1.35) barra4(x, y > 0 ? m - 0.2 : -m + 0.06, 1.15, 0.14, LUNA);
      barra4(-h * 0.62, -m * 0.5, L * 0.2, A * 0.5, CLARO, 0.12); barra4(h * 0.36, -m * 0.34, 0.8, A * 0.34, "rgba(15,18,21,0.32)", 0.08); barra4(-h * 0.08, -m * 0.34, 0.8, A * 0.34, "rgba(15,18,21,0.32)", 0.08);
    } else if (f === "camion" || f === "bomberos") {
      const c = f === "camion" ? Math.min(2.3, L * 0.4) : Math.min(2.2, L * 0.34);      // la cabina
      if (f === "camion") { barra4(-h - 0.02, -m - 0.02, L - c + 0.02, A + 0.04, "#3a4047"); barra4(-h, -A * 0.2, L - c, A * 0.4, "#23282d"); for (const x of [-h + 0.55, -h + 1.75]) for (const y of [-m, m - 0.5]) barra4(x, y, 1, 0.5, GOMA, 0.1); disco(-h + 1.6, 0, 0.45, "#59636c"); }
      else { barra4(-h + 0.15, -m * 0.84, L - c - 0.25, A * 0.84, "rgba(255,255,255,0.3)", 0.1); if (det) { for (const y of [-0.3, 0.3]) raya4(0.1, "#eef1f3", -h + 0.3, y, h - c - 0.3, y); for (let x = -h + 0.5; x < h - c - 0.4; x += 0.45) raya4(0.07, "#eef1f3", x, -0.3, x, 0.3); } barra4(h - c + 0.35, -m * 0.7, 0.3, A * 0.7, "#2f7bff", 0.08); }
      luna(h - 0.12, h - 0.62, 0.86, 0.9); if (det) raya4(0.06, "rgba(15,18,21,0.5)", h - c, -m, h - c, m);
    } else if (f === "furgo" || f === "ambulancia") {
      luna(h - 0.75, h - 1.55, 0.9, 0.8); if (det) for (const y of [-1, 1]) { poli(h - 1.7, y * m * 0.86, h - 2.5, y * m * 0.86, h - 2.5, y * m * 0.96, h - 1.5, y * m * 0.96); llena(LUNA); }
      barra4(-h + 0.25, -m * 0.8, L - 2.95, A * 0.8, CLARO, 0.1); if (det && f === "furgo") for (let x = -h + 0.8; x < h - 3; x += 0.75) raya4(0.05, "rgba(15,18,21,0.28)", x, -m * 0.72, x, m * 0.72);
      if (f === "ambulancia") { const x = -h + L * 0.28; barra4(x - 0.62, -0.2, 1.24, 0.4, "#e23b30"); barra4(x - 0.2, -0.62, 0.4, 1.24, "#e23b30"); barra4(h - 2.15, -m * 0.7, 0.3, A * 0.7, "#2f7bff", 0.08); }
    } else {
      luna(L * 0.235, L * 0.09, 0.86, 0.72); luna(-L * 0.38, -L * 0.27, 0.74, 0.68); barra4(-L * 0.265, -m * 0.68, L * 0.35, A * 0.68, CLARO, 0.12);
      if (det) for (const y of [-1, 1]) { poli(L * 0.07, y * m * 0.76, -L * 0.25, y * m * 0.74, -L * 0.33, y * m * 0.86, L * 0.17, y * m * 0.9); llena(LUNA); raya4(0.06, col, -L * 0.09, y * m * 0.74, -L * 0.09, y * m * 0.9); }
      if (f === "policia") { barra4(-0.16, -m * 0.62, 0.32, A * 0.31, "#2f7bff", 0.05); barra4(-0.16, 0, 0.32, A * 0.31, "#2f7bff", 0.05); if (det) { barra4(L * 0.25, -m * 0.8, L * 0.17, A * 0.8, "rgba(255,255,255,0.45)", 0.1); } }
    }
    if (det) for (const y of [-1, 1]) { disco(h - (caja4 ? 0.1 : 0.26), y * m * 0.72, 0.1, "#fff6d0", 0.17); barra4(-h + 0.02, y * m * 0.72 - 0.17, 0.13, 0.34, "#ff4a3d"); }
  }
  function remolque4(t, L, A, col, borde, an, s) {
    const h = L / 2, m = A / 2, semi = !/con /i.test(t), cuerpo = (c, r) => { g.beginPath(); redondo(-h, -m, L, A, r); llena(c); g.lineWidth = an / s; g.strokeStyle = borde; g.stroke(); };
    if (!semi) { raya4(0.12, GOMA, h - 0.1, -m * 0.5, h + 1, 0, h - 0.1, m * 0.5); disco(h + 1.05, 0, 0.1, GOMA); }      // la lanza
    if (/barca/i.test(t)) { raya4(0.14, "#59636c", -h, -m, -h, m); g.beginPath(); g.moveTo(-h, -m * 0.8); g.lineTo(L * 0.1, -m * 0.85); g.quadraticCurveTo(h * 0.8, -m * 0.6, h, 0); g.quadraticCurveTo(h * 0.8, m * 0.6, L * 0.1, m * 0.85); g.lineTo(-h, m * 0.8); g.closePath(); llena("#eef1f3"); g.lineWidth = an / s; g.strokeStyle = borde; g.stroke(); barra4(-h + 0.3, -m * 0.5, L * 0.5, A * 0.5, "#8a6a45", 0.15); return; }
    if (/portamotos/i.test(t)) { cuerpo("#59636c", 0.1); for (const y of [-0.38, 0.38]) { barra4(-0.95, y * A * 0.6 - 0.08, 1.9, 0.16, GOMA, 0.08); barra4(-0.45, y * A * 0.6 - 0.15, 0.9, 0.3, "#d9a441", 0.12); } return; }
    if (/caravana/i.test(t)) { cuerpo("#eef1f3", 0.35); barra4(h - 0.35, -m * 0.7, 0.2, A * 0.7, LUNA, 0.05); barra4(-0.5, -0.4, 1, 0.8, "rgba(15,18,21,0.25)", 0.1); raya4(0.12, col, -h + 0.2, -m * 0.8, h - 0.5, -m * 0.8); raya4(0.12, col, -h + 0.2, m * 0.8, h - 0.5, m * 0.8); return; }
    cuerpo(semi ? "#dfe4e8" : /lona/i.test(t) ? "#7d8791" : "#c9d1d8", 0.12); barra4(-h + 0.12, -m + 0.12, L - 0.24, A - 0.24, "rgba(15,18,21,0.08)", 0.08);
    if (L * s > 26 * dpr) for (let x = -h + 0.9; x < h - 0.3; x += semi ? 1.35 : 0.8) raya4(0.05, "rgba(15,18,21,0.3)", x, -m + 0.12, x, m - 0.12);
    barra4(-h + 0.1, -m, L - 0.2, 0.16, col); barra4(-h + 0.1, m - 0.16, L - 0.2, 0.16, col); if (/caballos/i.test(t)) { barra4(h - 0.5, -m * 0.7, 0.25, A * 0.7, LUNA, 0.05); }
  }
  function menudo(f, L, A, col, borde, an, s, marca4) {               // dos ruedas, a pie, animales y el tractor
    const h = L / 2, m = A / 2, rueda4 = (x, y, l, w) => barra4(x - l / 2, y - w / 2, l, w, GOMA, w / 2);
    if (marca4) { g.beginPath(); redondo(-h - 0.12, -m - 0.12, L + 0.24, A + 0.24, m + 0.12); g.fillStyle = "rgba(255,255,255,0.12)"; g.fill(); g.lineWidth = an / s; g.strokeStyle = borde; g.stroke(); }      // no tienen un contorno liso: el del elegido (y el de cómo lo ve) va alrededor
    g.lineCap = "round"; g.lineJoin = "round";
    if (f === "tractor") {
      for (const y of [-1, 1]) { rueda4(-h + 0.95, y * (m - 0.25), 1.6, 0.5); rueda4(h - 0.6, y * (m - 0.42), 0.9, 0.32); } raya4(0.16, "#59636c", h - 0.6, -m + 0.4, h - 0.6, m - 0.4);
      g.beginPath(); redondo(-0.1, -A * 0.2, h + 0.05, A * 0.4, 0.2); redondo(-h + 0.35, -A * 0.29, L * 0.42, A * 0.58, 0.15); llena(col); g.lineWidth = an / s; g.strokeStyle = borde; g.stroke(); barra4(-h + 0.5, -A * 0.23, L * 0.35, A * 0.46, LUNA, 0.1); barra4(-h + 0.68, -A * 0.17, L * 0.27, A * 0.34, col, 0.08);
    } else if (f === "moto" || f === "sidecar") {
      const y = f === "sidecar" ? -m + 0.4 : 0, a = f === "sidecar" ? 0.8 : A;
      if (f === "sidecar") { raya4(0.09, "#59636c", 0.1, y, 0.1, m - 0.3); raya4(0.09, "#59636c", -0.55, y, -0.55, m - 0.3); g.beginPath(); g.ellipse(-0.08, m - 0.4, L * 0.4, 0.38, 0, 0, 7); llena(col); g.lineWidth = an / s; g.strokeStyle = borde; g.stroke(); disco(-0.25, m - 0.4, 0.3, LUNA, 0.24); rueda4(-0.4, m - 0.05, 0.6, 0.14); }
      rueda4(h - 0.32, y, 0.62, 0.15); rueda4(-h + 0.32, y, 0.62, 0.19); g.beginPath(); g.moveTo(h - 0.45, y); g.quadraticCurveTo(0.35, y - 0.26, -0.1, y - 0.18); g.lineTo(-h + 0.3, y - 0.12); g.lineTo(-h + 0.3, y + 0.12); g.lineTo(-0.1, y + 0.18); g.quadraticCurveTo(0.35, y + 0.26, h - 0.45, y); llena(col); g.lineWidth = 0.05; g.strokeStyle = GOMA; g.stroke();
      raya4(0.07, GOMA, h * 0.4, y - a * 0.46, h * 0.5, y, h * 0.4, y + a * 0.46); for (const l of [-1, 1]) raya4(0.13, TELA, -0.22, y + l * 0.2, h * 0.4, y + l * a * 0.4); persona4(-0.24, y, 0.27, TELA, col); g.lineWidth = 0.05; g.strokeStyle = "#e8edf2"; g.beginPath(); g.arc(-0.2, y, 0.12, 0, 7); g.stroke();
    } else if (f === "bici") {
      rueda4(h - 0.34, 0, 0.68, 0.07); rueda4(-h + 0.34, 0, 0.68, 0.07); raya4(0.07, col, -h + 0.34, 0, h - 0.36, 0); raya4(0.06, GOMA, h - 0.62, -m, h - 0.5, 0, h - 0.62, m); for (const l of [-1, 1]) raya4(0.1, PIEL, -0.12, l * 0.17, h - 0.62, l * m * 0.85); persona4(-0.16, 0, 0.25, col, "#e8edf2");
    } else if (f === "patinete") {
      rueda4(h - 0.12, 0, 0.24, 0.07); rueda4(-h + 0.12, 0, 0.24, 0.07); barra4(-h + 0.15, -0.09, L - 0.4, 0.18, "#59636c", 0.07); raya4(0.06, GOMA, h - 0.28, -m, h - 0.2, 0, h - 0.28, m); for (const l of [-1, 1]) raya4(0.09, col, -0.1, l * 0.18, h - 0.28, l * m * 0.8); persona4(-0.14, 0, 0.24, col, "#e8edf2");
    } else if (f === "persona" || f === "paseo" || f === "silla") {
      const x = f === "paseo" ? -h + 0.3 : 0, r = f === "persona" ? Math.max(L, A) / 2 : 0.27;
      if (f === "paseo") { raya4(0.03, "#e8edf2", x + 0.15, 0.2, h - 0.6, 0.12); disco(h - 0.5, 0.12, 0.36, "#8a5a33", 0.13); disco(h - 0.12, 0.12, 0.12, "#6d4526"); }
      if (f === "silla") { for (const y of [-1, 1]) rueda4(-0.1, y * (m - 0.05), 0.62, 0.08); barra4(-0.3, -m + 0.12, 0.55, A - 0.24, "#59636c", 0.06); for (const y of [-0.1, 0.1]) raya4(0.11, TELA, 0.05, y, h - 0.08, y); }
      else for (const y of [-1, 1]) disco(x + r * 0.6, y * r * 0.42, r * 0.34, TELA, r * 0.17);      // la punta de los pies: hacia dónde va
      persona4(x, 0, r, col);
    } else {                                                         // animales: cuerpo, cuello, cabeza y rabo
      const pelo = f === "jinete" ? "#6d4526" : col, bl = f === "oveja"; raya4(A * 0.12, pelo, -h * 0.72, 0, -h, A * 0.12);
      g.beginPath(); g.ellipse(-h * 0.14, 0, L * 0.34, A * (bl ? 0.48 : f === "vaca" ? 0.46 : 0.38), 0, 0, 7); llena(pelo); g.lineWidth = an / s; g.strokeStyle = borde; g.stroke(); poli(h * 0.3, -A * 0.2, h * 0.72, -A * 0.12, h * 0.72, A * 0.12, h * 0.3, A * 0.2); llena(pelo); disco(h * 0.78, 0, L * 0.115, bl ? "#2b2622" : pelo, A * 0.17); g.lineWidth = an / s * 0.6; g.stroke();
      for (const y of [-1, 1]) { disco(h * 0.62, y * A * 0.22, L * 0.035, bl ? "#2b2622" : pelo, A * 0.11, y * 0.5); if (f === "ciervo") raya4(0.05, "#cbb48a", h * 0.66, y * A * 0.1, h * 0.55, y * A * 0.5, h * 0.8, y * A * 0.62); if (f === "vaca") raya4(0.06, "#efe6cf", h * 0.7, y * A * 0.14, h * 0.8, y * A * 0.34); }
      if (f === "vaca") { disco(-h * 0.35, A * 0.16, L * 0.1, "rgba(255,255,255,0.75)", A * 0.16); disco(h * 0.08, -A * 0.14, L * 0.08, "rgba(255,255,255,0.75)", A * 0.13); }
      if (f === "jinete") { for (const l of [-1, 1]) raya4(0.12, TELA, -0.1, l * 0.18, 0.2, l * 0.36); persona4(-0.1, 0, 0.27, col, GOMA); }
    }
    g.lineCap = "butt"; g.lineJoin = "miter";
  }
  // Pone la figura en su sitio. Con el plano pequeño o de lejos se dibuja algo más grande de lo que es, para que se vea.
  function figura(f, x, z, gi, L, A, a, sel, rem) {
    const chico4 = !["coche", "policia", "ambulancia", "bomberos", "bus", "camion", "furgo"].includes(f) && !rem, k = Math.max(1, chico4 && f !== "tractor" ? (a.cl === "persona" ? 10 : 17) * dpr / (L * esc) : 6.5 * dpr / (A * esc)), s = esc * k;
    const borde = sel ? "#ffffff" : ZONA[a.z] || "rgba(15,18,21,0.9)", an = (sel ? 2.4 : a.z ? 2 : 1) * dpr, col = a.color || "#9fb6d0";
    g.save(); g.translate(px(x), pz(z)); g.rotate(-gi); g.scale(s, s); if (rem) remolque4(texto(a.tipo), L, A, col, borde, an, s); else if (chico4) menudo(f, L, A, col, borde, an, s, sel || !!ZONA[a.z]); else carro(f, L, A, col, borde, an, s); g.restore();
  }
  function pintaPlano() {
    const r = lz.parentElement.getBoundingClientRect(), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr); if (!W || !H) return;
    if (lz.width !== W || lz.height !== H) { lz.width = W; lz.height = H; }
    const gr = document.body.classList.contains("planoGrande"); if (midiendo && !gr) midiendo = null;      // al encoger el plano se deja de medir
    if (!aMano && !arr) {                                            // el plano se encuadra solo, con suavidad, mientras no se haya movido a mano
      const t = encuadre();
      if (!vistaLista) { esc = t.esc; cx = t.cx; cz = t.cz; vistaLista = enlazado; }
      else if (sigueV && T.play && !ajusta) { esc = t.esc; cx = t.cx; cz = t.cz; }      // siguiendo en marcha va clavado: con suavidad se quedaba atrás
      else if (ajusta || sigueV) { esc += (t.esc - esc) * 0.3; cx += (t.cx - cx) * 0.3; cz += (t.cz - cz) * 0.3; if (Math.abs(t.esc / esc - 1) > 0.004 || Math.hypot(t.cx - cx, t.cz - cz) * esc > 1) pinta(); else { esc = t.esc; cx = t.cx; cz = t.cz; ajusta = false; } }
    }
    if ($("bEncuadra").hidden === aMano) { $("bEncuadra").hidden = !aMano; pideAparta(); }
    g.clearRect(0, 0, W, H);
    if (mapa && mapaZ) {                                             // solo el trozo que se ve, con suavizado de calidad; lo de fuera, del color del suelo
      if (mapaFondo) { g.fillStyle = mapaFondo; g.fillRect(0, 0, W, H); }
      const [mx, mz, mW, mH] = mapaZ, an = (q) => q.naturalWidth || q.width, al = (q) => q.naturalHeight || q.height; let n = 0; while (n < mapa.length - 1 && an(mapa[n + 1]) / mW >= esc * 0.95) n++;
      const im = mapa[n], kx = an(im) / mW, kz = al(im) / mH, x0 = Math.max(mx, cx - W / 2 / esc), x1 = Math.min(mx + mW, cx + W / 2 / esc), z0 = Math.max(mz, cz - H / 2 / esc), z1 = Math.min(mz + mH, cz + H / 2 / esc);
      if (x1 > x0 && z1 > z0) { g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = T.play ? "medium" : "high"; g.drawImage(im, (x0 - mx) * kx, (z0 - mz) * kz, (x1 - x0) * kx, (z1 - z0) * kz, px(x0), pz(z0), (x1 - x0) * esc, (z1 - z0) * esc); }
      if (mapaL) pintaLosa(W, H);
      g.globalAlpha = 1; g.fillStyle = "rgba(20,24,28,0.22)"; g.fillRect(0, 0, W, H);      // un velo: el suelo va apagado y los vehículos destacan
    }
    else {                                                           // mientras llega el dibujo de la glorieta: su calzada y su isleta, a compás
      g.fillStyle = "rgba(120,128,136,0.5)"; g.beginPath(); g.arc(px(0), pz(0), S.R * esc, 0, 7); g.arc(px(0), pz(0), S.R0 * esc, 0, 7, true); g.fill();
      g.strokeStyle = "rgba(214,222,228,0.4)"; g.lineWidth = dpr; g.beginPath(); g.arc(px(0), pz(0), S.R * esc, 0, 7); g.moveTo(px(S.R0), pz(0)); g.arc(px(0), pz(0), S.R0 * esc, 0, 7); g.stroke();
    }
    const paso = [1, 5, 10, 50].find((p) => p * esc >= 22 * dpr) || 100; g.strokeStyle = "rgba(214,222,228,0.10)"; g.lineWidth = 1; g.beginPath();
    for (let x = Math.ceil((cx - W / 2 / esc) / paso) * paso; px(x) < W; x += paso) { g.moveTo(px(x), 0); g.lineTo(px(x), H); }
    for (let z = Math.ceil((cz - H / 2 / esc) / paso) * paso; pz(z) < H; z += paso) { g.moveTo(0, pz(z)); g.lineTo(W, pz(z)); }
    g.stroke();
    if (gr) { g.font = 12 * dpr + "px system-ui, sans-serif"; g.textAlign = "left"; g.lineWidth = 3 * dpr; g.strokeStyle = "rgba(20,23,26,0.8)"; g.fillStyle = "rgba(232,237,242,0.9)"; const tx = "cuadro = " + paso + " m"; g.strokeText(tx, 12 * dpr, H - pie() - 10 * dpr); g.fillText(tx, 12 * dpr, H - pie() - 10 * dpr); }
    const rotula = (tx, x, y, col) => { g.lineWidth = 3 * dpr; g.strokeStyle = "rgba(20,23,26,0.85)"; g.fillStyle = col; g.strokeText(tx, x, y); g.fillText(tx, x, y); };
    // las marcas de frenazo en el suelo: salen cuando el vehículo empieza a frenar y crecen con él (dos rodadas si se está cerca; una raya si no)
    g.lineCap = "round"; g.lineJoin = "round";
    for (const f of S.frenos) {
      const p = lista(f.p).filter((q) => Array.isArray(q) && q.length >= 2), x0 = num(f.x0, 0), x1 = num(f.x1, x0); if (p.length < 2 || T.x < x0) continue;
      const k = x1 > x0 ? entre((T.x - x0) / (x1 - x0), 0, 1) : 1, n = Math.max(2, Math.round(k * (p.length - 1)) + 1), a = actor(f.id), sep = ((a && a.W) || 1.8) * 0.4;
      const raya = (s) => { g.beginPath(); for (let i = 0; i < n; i++) { const q = p[i], q0 = p[Math.max(0, i - 1)], q1 = p[Math.min(n - 1, i + 1)], dx = q1[0] - q0[0], dz = q1[1] - q0[1], d = Math.hypot(dx, dz) || 1, x = px(q[0] - dz / d * sep * s), y = pz(q[1] + dx / d * sep * s); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); };
      g.strokeStyle = "rgba(8,8,8,0.8)";
      if (sep * esc > 2.5 * dpr) { g.lineWidth = Math.max(1.4 * dpr, 0.24 * esc); raya(-1); raya(1); } else { g.lineWidth = Math.max(2.2 * dpr, 2 * sep * esc); raya(0); }
      if (gr) {                                                      // con el plano grande, cuánto mide (mientras frena, lo que lleva marcado)
        let m = 0; for (let i = 1; i < n; i++) m += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (k >= 1 && Number.isFinite(+f.m)) m = +f.m;
        g.font = "600 " + 12 * dpr + "px system-ui, sans-serif"; g.textAlign = "center"; rotula("Frenazo " + coma(m, 1) + " m", px(p[n - 1][0]), pz(p[n - 1][1]) + 20 * dpr, "#ffb9a8");
      }
    }
    g.lineCap = "butt"; g.lineJoin = "miter";
    // los vehículos: cada uno con su forma y de su color; el elegido, con borde blanco; los demás, con el color de cómo los ve el elegido
    // el tren, la barrera, la gente que baja y el agente
    const muneco = (x, z, col, borde, r0) => { const r = Math.max(r0 * dpr, 0.45 * esc); g.beginPath(); g.arc(px(x), pz(z), r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 1.6 * dpr; g.strokeStyle = borde; g.stroke(); };
    for (const b of lista(ex.bar)) { if (!b[4] && !b[5]) continue; const l = Math.max(2.4 * dpr, 0.4 * esc); g.beginPath(); g.moveTo(px(b[0]), pz(b[1])); if (b[4]) g.lineTo(px(b[2]), pz(b[3])); else g.lineTo(px(b[0] + (b[2] - b[0]) * 0.08), pz(b[1] + (b[3] - b[1]) * 0.08)); g.lineWidth = l; g.strokeStyle = "#e23b30"; g.stroke(); }
    for (const q of lista(ex.tren)) { const k = Math.max(1, 6 * dpr / (q[4] * esc)); g.save(); g.translate(px(q[0]), pz(q[1])); g.rotate(-q[2]); g.fillStyle = "#c9d1d8"; g.strokeStyle = "#15181b"; g.lineWidth = 1.4 * dpr; const Lt = q[3] * esc, At = q[4] * esc * k; g.beginPath(); redondo(-Lt / 2, -At / 2, Lt, At, At * 0.35); g.fill(); g.stroke(); g.fillStyle = "#3a6fd8"; g.fillRect(-Lt / 2 + At * 0.4, -At * 0.1, Lt - At * 0.8, At * 0.2); g.restore(); }
    for (const q of lista(ex.gente)) muneco(q[0], q[1], "#e8d9b0", "#15181b", 3.2);
    for (const q of S.fijos) { muneco(+q[0], +q[1], "#e9f04a", "#15181b", 4); }
    for (const a of [...S.actores.filter((q) => !q.cl || q.cl === "vehiculo"), ...S.actores.filter((q) => q.cl && q.cl !== "vehiculo")]) { const q = pos.get(a.id); if (!q) continue; const sel = a.id === S.sel;      // la gente, las bicis y los animales, encima
      const f = formaDe(a), semi = f === "camion" && a.rem;
      const cola4 = () => { if (a.rem && q.length >= 7) figura(f, q[4], q[5], q[6], a.rem[0], a.rem[1], a, sel, true); }; if (!semi) cola4();      // el semirremolque va encima de la cabeza tractora; los demás, detrás
      figura(f, q[1], q[2], q[3], a.L || 4.3, a.W || 1.8, a, sel); if (semi) cola4(); }
    // las medidas (cinta): línea amarilla con sus dos extremos y los metros
    const punto = (x, z, r) => { g.beginPath(); g.arc(px(x), pz(z), r * dpr, 0, 7); g.fillStyle = "#ffd84a"; g.fill(); g.lineWidth = 1.2 * dpr; g.strokeStyle = "rgba(20,23,26,0.9)"; g.stroke(); };
    for (const r of S.reglas) {
      if (!Array.isArray(r) || r.length < 4) continue; const ax = +r[0], az = +r[1], bx = +r[2], bz = +r[3], m = Number.isFinite(+r[4]) ? +r[4] : Math.hypot(bx - ax, bz - az); if (![ax, az, bx, bz].every(Number.isFinite)) continue;
      g.lineCap = "round"; for (const [an, col] of [[4.5, "rgba(20,23,26,0.75)"], [2, "#ffd84a"]]) { g.beginPath(); g.moveTo(px(ax), pz(az)); g.lineTo(px(bx), pz(bz)); g.lineWidth = an * dpr; g.strokeStyle = col; g.stroke(); } g.lineCap = "butt";
      punto(ax, az, 3.6); punto(bx, bz, 3.6);
      const d = Math.hypot(bx - ax, bz - az) || 1; let nx = -(bz - az) / d, nz = (bx - ax) / d; if (nz > 0 || (nz === 0 && nx > 0)) { nx = -nx; nz = -nz; }      // el número, al lado de la línea, por arriba
      g.font = "700 " + (gr ? 13 : 10) * dpr + "px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; rotula(coma(m, 1) + " m", px((ax + bx) / 2) + nx * 12 * dpr, pz((az + bz) / 2) + nz * 12 * dpr, "#ffd84a"); g.textBaseline = "alphabetic";
    }
    if (midiendo && midiendo.a) { punto(midiendo.a[0], midiendo.a[1], 4.5); g.beginPath(); g.arc(px(midiendo.a[0]), pz(midiendo.a[1]), 10 * dpr, 0, 7); g.lineWidth = 1.6 * dpr; g.strokeStyle = "#ffd84a"; g.stroke(); }
    // desde dónde mira la pantalla grande
    if (enlazado) {
      const s = Math.sin(cam.pol), mg = 12 * dpr; let ox = cam.tx + cam.r * s * Math.sin(cam.az), oz = cam.tz + cam.r * s * Math.cos(cam.az), ang = Math.atan2(-Math.cos(cam.az), -Math.sin(cam.az));
      const q = dentro() && pos.get(S.sel); if (q) { ox = q[1]; oz = q[2]; }
      const tX = entre(px(ox), mg, W - mg); let tZ = entre(pz(oz), mg, H - pie() - mg); if (gr && tX < 124 * dpr) tZ = Math.min(tZ, H - pie() - 34 * dpr); g.save(); g.translate(tX, tZ);      // sin pisar el rótulo de la escala
     
      if (!q && cam.r * s < 1.5) { g.strokeStyle = "rgba(63,214,208,0.95)"; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(0, 0, 7 * dpr, 0, 7); g.moveTo(-11 * dpr, 0); g.lineTo(11 * dpr, 0); g.moveTo(0, -11 * dpr); g.lineTo(0, 11 * dpr); g.stroke(); }      // mirando desde arriba: una diana
      else { g.rotate(ang); g.fillStyle = "rgba(63,214,208,0.95)"; g.strokeStyle = "rgba(15,18,21,0.8)"; g.lineWidth = dpr; g.beginPath(); g.moveTo((q ? 16 : 9) * dpr, 0); g.lineTo(-7 * dpr, -7 * dpr); g.lineTo(-7 * dpr, 7 * dpr); g.closePath(); g.fill(); g.stroke(); }
      g.restore();
    }
    if (gr && S.nombres) {      // los nombres: primero el elegido; el que caería encima de otro se prueba por debajo y, si tampoco cabe, no se escribe
      g.font = "600 " + 12 * dpr + "px system-ui, sans-serif"; g.textAlign = "center"; const puestos = [], al = 13 * dpr;
      const pon = (tx, x, z, sep, col) => { const an = g.measureText(tx).width / 2 + 2 * dpr, X = px(x), Z = pz(z); for (const y of [Z - sep - 4 * dpr, Z + sep + 13 * dpr]) { if (puestos.some((p) => Math.abs(p[0] - X) < p[2] + an && Math.abs(p[1] - y) < al)) continue; puestos.push([X, y, an]); rotula(tx, X, y, col); return; } };
      for (const a of [...S.actores.filter((q) => q.id === S.sel), ...S.actores.filter((q) => q.id !== S.sel)]) { const q = pos.get(a.id); if (!q || !a.nombre) continue; if (S.de[a.id] && !cosa(S.de[a.id]).nombre) continue; pon(a.nombre, q[1], q[2], Math.max(9 * dpr, ((a.L || 4.3) * Math.abs(Math.sin(q[3])) + (a.W || 1.8) * Math.abs(Math.cos(q[3]))) * esc * 0.5), "#e8edf2"); }
      for (const q of S.fijos) pon(texto(q[2]), +q[0], +q[1], 6 * dpr, "#f3f7a0");
    }
    const el0 = S.actores.find((a) => a.id === S.sel);
    $("elegida").textContent = !enlazado ? "" : midiendo ? "Midiendo: toca el " + (midiendo.a ? "segundo" : "primer") + " punto. Un dedo mueve el plano, dos lo acercan." : (el0 ? el0.nombre + " (" + el0.tipo + ") · " : "") + "Toca un vehículo para elegirlo. Un dedo mueve el plano, dos lo acercan.";
  }
  // Con el plano grande: tocar un vehículo lo elige (para seguirlo, subirse a él o ver lo que ve); arrastrar mueve el plano; dos dedos lo acercan.
  const tocado = (x, z) => { let m = null, dm = 1e9; for (const a of S.actores) { const q = pos.get(a.id); if (!q) continue; const d = Math.hypot(q[1] - x, q[2] - z), tope = Math.max((a.L || 4.3) * 0.6, 26 * dpr / esc); if (d < tope && d < dm) { dm = d; m = a; } } return m; };
  lz.addEventListener("pointerdown", (e) => {
    e.preventDefault(); if (!enlazado || !document.body.classList.contains("planoGrande")) return; try { lz.setPointerCapture(e.pointerId); } catch (err) { /* puntero de prueba */ }
    dedosP.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedosP.size === 1) arr = { id: e.pointerId, mov: 0 };
    else if (dedosP.size === 2) { const [a, b] = [...dedosP.values()]; arr = { dos: true, d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, e0: esc, m: aMetros((a.x + b.x) / 2, (a.y + b.y) / 2), mov: 99 }; }
  });
  lz.addEventListener("pointermove", (e) => {
    const d = dedosP.get(e.pointerId); if (!d || !arr) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    if (arr.dos) { const [a, b] = [...dedosP.values()]; if (!b) return; aMano = true; sigueV = false;
      esc = entre(arr.e0 * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / arr.d0, ESC_MIN, ESC_MAX); const m = aMetros((a.x + b.x) / 2, (a.y + b.y) / 2); cx += arr.m[0] - m[0]; cz += arr.m[1] - m[1]; botones(); pinta(); return; }
    if (e.pointerId !== arr.id) return; arr.mov += Math.abs(dx) + Math.abs(dy);
    if (arr.mov > 8) { aMano = true; sigueV = false; cx -= dx * dpr / esc; cz -= dy * dpr / esc; botones(); pinta(); }
  });
  const sueltaP = (e) => {
    if (!dedosP.delete(e.pointerId) || !arr) return;
    if (arr.dos) { if (!dedosP.size) arr = null; return; }
    if (e.pointerId !== arr.id) return;
    if (arr.mov <= 8 && e.type === "pointerup") { const m = aMetros(e.clientX, e.clientY); if (midiendo) tocaMedir(m); else { const a = tocado(...m); if (a && a.id !== S.sel) { S.sel = a.id; canal.manda({ t: "sel", id: a.id }); } } }
    arr = null; pinta();
  };
  lz.addEventListener("pointerup", sueltaP); lz.addEventListener("pointercancel", sueltaP);
  lz.addEventListener("wheel", (e) => { e.preventDefault(); if (!document.body.classList.contains("planoGrande")) return; const m0 = aMetros(e.clientX, e.clientY); aMano = true; sigueV = false; esc = entre(esc * Math.exp(-e.deltaY * 0.0012), ESC_MIN, ESC_MAX); const m1 = aMetros(e.clientX, e.clientY); cx += m0[0] - m1[0]; cz += m0[1] - m1[1]; botones(); pinta(); }, { passive: false });      // con ratón, para probar
  // Medir entre dos puntos: se agranda el plano y los dos toques siguientes marcan los extremos; la medida la guarda y la dibuja el visor (aquí y en la pantalla grande).
  function empiezaMedir() { if (!grande()) planoGrande(true); midiendo = { a: null }; tostada("Toca el primer punto", "", 7000); pinta(); }
  function tocaMedir(m) {
    const p = [+m[0].toFixed(2), +m[1].toFixed(2)];
    if (!midiendo.a) { midiendo.a = p; tostada("Toca el segundo punto", "", 7000); }
    else { const a = midiendo.a, d = Math.hypot(p[0] - a[0], p[1] - a[1]); midiendo = null; if (d < 0.05) tostada("Los dos puntos son el mismo: no se ha medido nada.", "no", 3500); else { canal.manda({ t: "regla", a, b: p }); tostada("Medido: " + coma(d, 1) + " m", "si", 3500); } }
    pinta();
  }
  $("bEncuadra").addEventListener("click", () => { aMano = false; ajusta = true; pinta(); });
  $("bSigue").addEventListener("click", () => { sigueV = !sigueV; aMano = false; ajusta = true; botones(); pinta(); });

  // ---------- Barra del tiempo (dentro del plano, abajo) y sus botones (a los lados) ----------
  const barra = $("barra"); let arrT = false;
  const mandaIr = grifo((fin) => canal.manda({ t: "ir", x: +(barra.value / 1000).toFixed(4) }, !fin));
  barra.addEventListener("input", () => { arrT = true; T.x = barra.value / 1000; T.s = T.x * T.dur; pintaTiempo(); mandaIr(); });
  barra.addEventListener("change", () => { mandaIr.ya(); arrT = false; });
  for (const n of ["pointerup", "pointercancel"]) barra.addEventListener(n, () => setTimeout(() => { arrT = false; }, 250));
  // El reloj, con dos decimales (con el plano pequeño, solo el instante: no cabe más); en cian mientras hay un bucle puesto.
  function pintaTiempo() { if (!arrT) barra.value = Math.round(T.x * 1000); const r = $("reloj"), hay = S.bucle === "todo" || S.bucle === "marc"; r.textContent = grande() ? (hay ? "↻ " : "") + coma(T.s, 2) + " / " + coma(T.dur, 1) + " s" : coma(T.s, 2) + " s"; r.classList.toggle("bucle", hay); }
  function pintaMarcas() {                                           // sobre la barra: dónde cambia el texto de la escena, dónde es el choque, los marcadores puestos a mano (banderitas), el trozo que se repite y las capturas
    const c = $("marcas"), pc = (x) => (entre(+x || 0, 0, 1) * 100).toFixed(2) + "%"; c.textContent = "";
    if (S.tramo && S.bucle === "marc") { const a = entre(+S.tramo[0] || 0, 0, 1), b = entre(+S.tramo[1] || 0, 0, 1); if (b > a) c.append(el("b", { className: "tramo", style: "left:" + pc(a) + ";width:" + ((b - a) * 100).toFixed(2) + "%" })); }
    for (const x of S.marcas) c.append(el("i", { style: "left:" + pc(x) }));
    if (S.choque >= 0) c.append(el("i", { className: "choque", style: "left:" + pc(S.choque) }));
    for (const s of S.fotos) c.append(el("i", { className: "foto", style: "left:" + pc(s / (S.dur || 1)) }));
    for (const x of S.marc) c.append(el("i", { className: "mia", style: "left:" + pc(x) }));
  }
  const VELS = [0.25, 0.5, 1, 2]; let modoBola = "";
  $("tIni").addEventListener("click", () => canal.manda({ t: "ini" })); $("tPlay").addEventListener("click", () => canal.manda({ t: "play" }));
  // ‹ › pasan un fotograma y ◂◂ ▸▸, cinco (lo mismo que en la pantalla grande); con el dedo puesto, siguen solos.
  for (const [id, d, f] of [["tAtr5", -1, 5], ["tAtr", -1, 1], ["tDel", 1, 1], ["tDel5", 1, 5]]) {
    const b = $(id), da = () => { if (enlazado) canal.manda(f === 5 ? { t: "paso", d, n: 5 } : { t: "paso", d, f: 1 }); }; let t1 = 0, t2 = 0; const para = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = 0; };
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); para(); if (!enlazado) return; try { b.setPointerCapture(e.pointerId); } catch (err) { /* puntero de prueba */ } da(); t1 = setTimeout(() => { t2 = setInterval(da, f === 5 ? 110 : 50); }, 380); });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, para);
    b.addEventListener("click", (e) => { if (e.detail === 0) da(); });      // con teclado (con el dedo ya lo ha hecho "pointerdown")
    b.addEventListener("contextmenu", (e) => e.preventDefault()); document.addEventListener("visibilitychange", para);
  }
  $("tVel").addEventListener("click", () => canal.manda({ t: "vel", v: VELS[(VELS.indexOf(S.vel) + 1) % VELS.length] }));
  $("tVar").addEventListener("click", () => { const e = escena(); if (!e || e.variantes.length < 2) return; const v = (S.iVar + 1) % e.variantes.length; canal.manda({ t: "escena", id: e.id, v }); tostada((e.variantes[v].ok ? "Bien hecho: " : "Mal hecho: ") + e.variantes[v].n, e.variantes[v].ok ? "si" : "no", 3500); });
  function botones() {
    $("tPlay").innerHTML = icoDe(T.play ? "pausa" : "sigue"); $("tPlay").setAttribute("aria-pressed", String(T.play));
    $("tVel").textContent = "×" + String(S.vel).replace(".", ",");
    const e = escena(), v = e && e.variantes[S.iVar], b = $("tVar"); b.hidden = !v; if (v) { b.textContent = v.ok ? "✓ Bien" : "✗ Mal"; b.className = "txt " + (v.ok ? "bien" : "mal"); }
    $("bSigue").classList.toggle("on", sigueV); $("bSigue").textContent = S.suelo === "tramo" && sigueV ? "Ver la carretera entera" : "Seguir al vehículo"; pintaTiempo(); rapidos(); if (modoBola !== grande() + S.esc) { modoBola = grande() + S.esc; pideAparta(); }
  }

  // ---------- Lo más usado, a un toque ----------
  // «Momento»: reproduce hasta el próximo texto de la escena y se para solo; si ya no quedan, abre la otra versión y luego la escena siguiente.
  // «Vista»: va pasando por las vistas; con el dedo puesto se abre el menú Vista entero. «Escena»: la siguiente de la lista del profesor (o del grupo).
  const NOM_V = { libre: ["Libre", "girar"], planta: ["Arriba", "arriba"], seguir: ["Seguir", "seguir"], dentro: ["Dentro", "conducir"], retro: ["Espejos", "espejo"] }, VUELTA = ["libre", "planta", "seguir", "dentro"];
  function rapidos() {
    const v = NOM_V[S.modo] || NOM_V.libre, k = S.clase, pon = (id, ico, tx) => { const b = $(id), h = icoDe(ico) + "<span></span>"; if (b.dataset.i !== ico) { b.innerHTML = h; b.dataset.i = ico; } b.lastChild.textContent = tx; };
    pon("qMom", "momento", "Momento"); pon("qVista", v[1], v[0]); pon("qEsc", "escSig", S.sen && !(k && k.lista) ? "Señal " + S.sen.i + "/" + S.sen.n : k && k.n && k.i ? "Escena " + k.i + "/" + k.n : k && k.lista ? "Mi clase" : "Escena"); $("qMom").hidden = $("qEsc").hidden = !k; $("qVista").hidden = !S.esc;
  }
  $("qMom").addEventListener("click", () => canal.manda({ t: "clase", q: "mom" }));
  $("qEsc").addEventListener("click", () => { const k = S.clase; if (S.sen && !(k && k.lista)) { pasaSenal(1); return; } if (k && k.i >= k.n) { tostada(k.lista ? "Es la última de «Mi clase»." : "Es la última de este grupo: elige otro en Escenas.", "", 3500); return; } canal.manda({ t: "clase", q: "esc" }); });
  { const b = $("qVista"); let t1 = 0, largo = false;
    b.addEventListener("pointerdown", (e) => { largo = false; clearTimeout(t1); t1 = setTimeout(() => { largo = true; if (enlazado) abreMenuEn("Cámara"); }, 420); });
    for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, () => clearTimeout(t1)); b.addEventListener("contextmenu", (e) => e.preventDefault());
    b.addEventListener("click", () => { if (largo) { largo = false; return; } const m = VUELTA[(VUELTA.indexOf(S.modo) + 1) % VUELTA.length]; canal.manda(m === "seguir" ? { t: "lado", l: "T" } : { t: "modo", m }); }); }

  // ---------- Bola de vista ----------
  try { if (localStorage.getItem("mandovial.bola")) document.body.classList.add("bolaGrande"); } catch (err) { /* sin almacén */ }
  const lb = $("bola"), gb = lb.getContext("2d"); let arB = null, pomos = []; const dedosB = new Map();
  const EJES = () => { const fX = Math.sin(S.frente), fZ = Math.cos(S.frente); return [["F", fX, 0, fZ, "#ffb224"], ["T", -fX, 0, -fZ, "#b48cff"], ["D", -fZ, 0, fX, "#ff6b6b"], ["I", fZ, 0, -fX, "#3fd6d0"], ["A", 0, 1, 0, "#e8edf2"]]; };
  function pintaBola() {
    const lado = lb.getBoundingClientRect().width, W = Math.round(lado * dpr); if (!W) return; if (lb.width !== W) { lb.width = W; lb.height = W; }
    const u = dpr * Math.max(1, lado / 190), c = W / 2, R = W * 0.37, sa = Math.sin(cam.az), ca = Math.cos(cam.az), sp = Math.sin(cam.pol), cp = Math.cos(cam.pol);
    // lo que ve la cámara: derecha, arriba y "hacia quien mira"
    const pr = (x, y, z) => [c + (x * ca - z * sa) * R, c - (-x * cp * sa + y * sp - z * cp * ca) * R, x * sp * sa + y * cp + z * sp * ca];
    gb.clearRect(0, 0, W, W);
    const f = gb.createRadialGradient(c - R * 0.35, c - R * 0.45, R * 0.1, c, c, R * 1.05); f.addColorStop(0, "rgba(70,80,92,0.9)"); f.addColorStop(1, "rgba(14,17,20,0.95)");
    gb.beginPath(); gb.arc(c, c, R * 1.04, 0, 7); gb.fillStyle = f; gb.fill(); gb.lineWidth = u; gb.strokeStyle = "rgba(232,237,242,0.28)"; gb.stroke();
    const anillo = (fn, fuerza) => { for (let i = 0; i < 48; i++) { const a = fn(i / 48 * Math.PI * 2), b = fn((i + 1) / 48 * Math.PI * 2), p = pr(...a), q = pr(...b); gb.beginPath(); gb.moveTo(p[0], p[1]); gb.lineTo(q[0], q[1]); gb.strokeStyle = "rgba(232,237,242," + (fuerza || 1) * (p[2] + q[2] > 0 ? 0.34 : 0.1) + ")"; gb.stroke(); } };
    const fX = Math.sin(S.frente), fZ = Math.cos(S.frente); gb.lineWidth = u * 0.8;
    anillo((a) => [Math.cos(a), 0, Math.sin(a)]); anillo((a) => [fX * Math.cos(a), Math.sin(a), fZ * Math.cos(a)]); anillo((a) => [-fZ * Math.cos(a), Math.sin(a), fX * Math.cos(a)]);
    // la escena en pequeño sobre el suelo de la bola: la glorieta, sus cuatro calles y los vehículos, cada uno de su color
    const alc = S.R + 26, k = 0.92 / alc; gb.lineWidth = u;
    anillo((a) => [Math.cos(a) * S.R * k, 0, Math.sin(a) * S.R * k], 1.6); anillo((a) => [Math.cos(a) * S.R0 * k, 0, Math.sin(a) * S.R0 * k], 1.6);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = pr(dx * S.R * k, 0, dz * S.R * k), q = pr(dx * 0.92, 0, dz * 0.92); gb.beginPath(); gb.moveTo(p[0], p[1]); gb.lineTo(q[0], q[1]); gb.strokeStyle = "rgba(232,237,242,0.5)"; gb.lineWidth = 2.2 * u; gb.stroke(); }
    const caja = (x, z, gi, L, A, col, ancho) => { const co = Math.cos(gi), si = Math.sin(gi), es = [[-L / 2, -A / 2], [L / 2, -A / 2], [L / 2, A / 2], [-L / 2, A / 2]].map(([a, b]) => pr((x + a * co + b * si) * k, 0, (z - a * si + b * co) * k)); gb.beginPath(); es.forEach((p, i) => (i ? gb.lineTo(p[0], p[1]) : gb.moveTo(p[0], p[1]))); gb.closePath(); gb.fillStyle = col; gb.fill(); gb.strokeStyle = col; gb.lineWidth = ancho * u; gb.stroke(); };
    for (const a of S.actores) { const q = pos.get(a.id); if (!q || Math.hypot(q[1], q[2]) * k > 1) continue; const sel = a.id === S.sel, kk = sel ? 1.7 : 1.3;      // algo más grandes de lo que son, para que se vean
      if (a.rem && q.length >= 7) caja(q[4], q[5], q[6], a.rem[0] * kk, a.rem[1] * kk, a.color, 1);
      caja(q[1], q[2], q[3], (a.L || 4.3) * kk, (a.W || 1.8) * kk, a.color, 1);
      if (sel) { const p = pr(q[1] * k, 0, q[2] * k); gb.beginPath(); gb.arc(p[0], p[1], 5 * u, 0, 7); gb.strokeStyle = "#ffffff"; gb.lineWidth = 1.4 * u; gb.stroke(); } }
    // los cinco puntos: frente, trasera, derecha, izquierda (del vehículo elegido) y arriba
    pomos = EJES().map(([n, x, y, z, col]) => { const p = pr(x, y, z); return { n, x: p[0], y: p[1], d: p[2], col }; }).sort((a, b) => a.d - b.d);
    for (const p of pomos) { const r = (p.d > 0 ? 9.5 : 7) * u; gb.globalAlpha = p.d > 0 ? 1 : 0.5; gb.beginPath(); gb.arc(p.x, p.y, r, 0, 7); gb.fillStyle = p.col; gb.fill(); gb.fillStyle = "#14171a"; gb.font = "600 " + r * 1.1 + "px system-ui, sans-serif"; gb.textAlign = "center"; gb.textBaseline = "middle"; gb.fillText(p.n, p.x, p.y + u * 0.5); gb.globalAlpha = 1; }
    gb.textBaseline = "alphabetic";
  }
  const enPomo = (e) => { const r = lb.getBoundingClientRect(), x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr, u = dpr * Math.max(1, r.width / 190); let m = ""; for (const p of pomos) if (Math.hypot(p.x - x, p.y - y) < 14 * u) m = p.n; return m; };
  lb.addEventListener("pointerdown", (e) => {
    e.preventDefault(); if (!enlazado) return; try { lb.setPointerCapture(e.pointerId); } catch (err) { /* puntero de prueba */ }
    dedosB.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedosB.size === 2) { const [a, b] = [...dedosB.values()]; arB = { dos: true, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mov: 99 }; return; }      // dos dedos en la bola: acercar y alejar
    if (dedosB.size === 1) { const r = lb.getBoundingClientRect(), lado = e.clientX < r.left + r.width / 2 ? 1 : -1, a = arB = { id: e.pointerId, x: e.clientX, y: e.clientY, mov: 0, pomo: enPomo(e), lado, gira: 0, t: 0 };
      a.t = setTimeout(() => { if (arB !== a || a.mov > 4 || dentro()) return; a.gira = 1; let t0 = performance.now(); (function sigue() { if (arB !== a) return; const t1 = performance.now(); cam.az += lado * 1.5 * Math.min(0.05, (t1 - t0) / 1000); t0 = t1; mandaCam(); pinta(); requestAnimationFrame(sigue); })(); }, 240); }      // dedo quieto a un lado: la vista da vueltas sola
  });
  lb.addEventListener("pointermove", (e) => {
    const d = dedosB.get(e.pointerId); if (!d || !arB) return; d.x = e.clientX; d.y = e.clientY;
    if (arB.dos) { const [a, b] = [...dedosB.values()]; if (!b) return; const di = Math.hypot(a.x - b.x, a.y - b.y) || 1; zoomPor(arB.d / di); arB.d = di; return; }
    if (e.pointerId !== arB.id) return; const dx = e.clientX - arB.x, dy = e.clientY - arB.y, sens = 2.1 / 2.6 / (lb.getBoundingClientRect().width || 150); arB.x = e.clientX; arB.y = e.clientY; arB.mov += Math.abs(dx) + Math.abs(dy);
    if (arB.mov > 4 && !arB.gira) gira(dx * sens, dy * sens);
  });
  const sueltaB = (e) => {
    if (!dedosB.delete(e.pointerId) || !arB) return;
    if (arB.dos) { if (!dedosB.size) { sueltaVista(); arB = null; } return; }
    if (e.pointerId !== arB.id) return;
    clearTimeout(arB.t);
    if (arB.gira) mandaCam.ya(); else if (arB.mov <= 4 && e.type === "pointerup") { if (arB.pomo) canal.manda({ t: "vista", eje: arB.pomo }); else { gira(-arB.lado * Math.PI / 12 / 2.6, 0); sueltaVista(); } } else if (arB.mov > 4) sueltaVista();
    arB = null;
  };
  lb.addEventListener("pointerup", sueltaB); lb.addEventListener("pointercancel", sueltaB);

  // ---------- Hojas ----------
  // (montaHoja, cierraHoja y pulsa están arriba, fuera de inicia: también los usa la pantalla del código)
  const AVISO = "Contenido de prueba: las normas se han cotejado con el Reglamento General de Circulación, pero falta que lo revise un profesor de autoescuela.";
  // Escenas: la lista entera, por grupos, con el título completo y sus versiones: la bien hecha SIEMPRE a la izquierda y la mal hecha a la derecha
  // (lo que se manda es el número de la versión tal como viene en el catálogo, no el sitio en que se enseña).
  // Favoritos: los guarda el visor (cada ordenador, los suyos); aquí se enseñan en un grupo aparte, el primero, y se ponen y quitan con la estrella.
  // «Mi clase»: la lista que prepara el profesor (también la guarda el visor; es la que recorren «Momento» y «Escena»). «Recientes»: las últimas que se han
  // puesto desde este teléfono; esas las recuerda el mando. Los tres grupos llevan un identificador que empieza por «*».
  const MIA = "*mia", REC = "*rec", enMia = (id) => !!S.mia && S.mia.includes(id), ponMia = (id) => canal.manda({ t: "miClase", id, si: !enMia(id) }), especial = (id) => String(id)[0] === "*";
  let recientes = []; try { recientes = lista(JSON.parse(localStorage.getItem("mandovial.rec") || "[]")).filter((x) => typeof x === "string").slice(0, 12); } catch (err) { recientes = []; }
  function apuntaReciente(id) { if (!id) return; recientes = [id, ...recientes.filter((x) => x !== id)].slice(0, 12); try { localStorage.setItem("mandovial.rec", JSON.stringify(recientes)); } catch (err) { /* vale mientras no se cierre */ } }
  const FAV = "*fav", esFav = (id) => !!S.favs && S.favs.includes(id), ponFav = (id) => canal.manda({ t: "fav", id, si: !esFav(id) }); let altoFav = 0;
  function estrella(e, enFav) {
    const si = esFav(e.id), b = el("button", { type: "button", textContent: si ? "★" : "☆", style: "flex:none;width:46px;min-height:40px;padding:0;font-size:20px;line-height:1;" + (si ? "color:var(--acento)" : "color:var(--tenue)") });
    b.setAttribute("aria-label", si ? "Quitar de favoritos" : "Guardar en favoritos"); b.setAttribute("aria-pressed", String(si));
    b.addEventListener("click", () => { altoFav = enFav ? 0 : cuerpo.scrollHeight; ponFav(e.id); }); return b;      // al crecer o encoger el grupo de arriba, la lista se recoloca para que la escena tocada no se mueva
  }
  function botonMia(e, propio) {
    const si = enMia(e.id), b = el("button", { type: "button", textContent: si ? "✓" : "+", style: "flex:none;width:46px;min-height:40px;padding:0;font-size:20px;line-height:1;" + (si ? "color:#4fd08a" : "color:var(--tenue)") });
    b.setAttribute("aria-label", si ? "Quitar de mi clase" : "Añadir a mi clase"); b.setAttribute("aria-pressed", String(si)); b.addEventListener("click", () => { altoFav = propio ? 0 : cuerpo.scrollHeight; ponMia(e.id); }); return b;
  }
  const icoGrupo = (q) => { if (q && q.id === FAV) return "fav"; if (q && q.id === MIA) return "pizarra"; if (q && q.id === REC) return "reloj"; if (q && ICO["g_" + q.id]) return "g_" + q.id; if (q && q.id === "choques") return "golpe"; const s = ((q && q.id) || "") + " " + ((q && q.nombre) || ""); return /glorieta|rotonda/i.test(s) ? "glorieta" : /sem[aá]foro/i.test(s) ? "semaforo" : /peat|cebra|paso/i.test(s) ? "cebra" : /cruce|intersec/i.test(s) ? "cruce" : "escena"; };
  // Los grupos, en el orden en que los manda el visor, cada uno con sus escenas; las que no digan grupo (o digan uno que no está) van aparte, al final.
  const CORTO_G = { averias: "Testigos y averías", traccion: "Tracción", tresfrenadas: "La misma frenada", cruces: "Cruces", senales: "Stop, ceda y semáforos", estrechos: "Estrechos", bicis: "Bicis y motos", urgencias: "Urgencias", carriles: "Carriles", incorporaciones: "Cambios de carril", adelantar: "Adelantar", autovia: "Autovía", giros: "Giros y marcha atrás", estacionar: "Estacionar", choques: "Choques", frenada: "Frenada", fisica: "Viento, agua y carga", lentos: "Lentos y parados", visibilidad: "Ver y ser visto", remolques: "Remolques", temario: "Agente, tren y más" };      // en las casillas del menú y en las pestañas de la lista caben dos líneas cortas; el nombre entero va en la lista
  const nomG = (g) => (fams.length ? g.nombre : CORTO_G[g.id]) || g.nombre || g.id;
  // Familias (cruces, ciudad, motos…): cada una con sus grupos. Los que no tienen (favoritos, mi clase, recientes, casos propios) van sueltos y primero.
  const ICO_F = { cruces: "cruces", glorietas: "glorietas", ciudad: "peatones", dosruedas: "dosruedas", carretera: "n_curvas", autopista: "autovia", tiempo: "x_clima", conductor: "conductor", coche: "averias", accidentes: "choques", agentes: "urgencias", grandes: "largos" };
  const icoFam = (f) => icoGrupo({ id: ICO_F[f.id] || f.id, nombre: f.nombre }), porFam = (gs) => fams.map((f) => ({ f, gs: gs.filter((q) => q.g.fam === f.id) })).filter((x) => x.gs.length), sueltos = (gs) => (fams.length ? gs.filter((q) => !q.g.fam) : gs), nF = (x) => x.gs.reduce((a, q) => a + q.e.length, 0);
  // «Con este permiso»: solo las escenas que se ofrecen con el vehículo elegido (e.pm viene del visor). Con el coche valen todas.
  const conPermiso = () => permisos.length > 0 && !!S.permiso && S.permiso !== "B", vale = (e) => !soloPerm || !conPermiso() || typeof e.pm !== "string" || e.pm.split(" ").includes(S.permiso);
  function porGrupos() {
    const l = grupos.map((q) => ({ g: q, e: cat.filter((e) => e.grupo === q.id && vale(e)) })).filter((q) => q.e.length), resto = cat.filter((e) => vale(e) && e.grupo !== "catalogo" && !grupos.some((q) => q.id === e.grupo));      // los casos de una señal (catalogo) tienen su propio menú
    if (resto.length) l.push({ g: { id: "", nombre: l.length ? "Otras" : "Escenas" }, e: resto });
    const de = (ids) => ids.map((id) => cat.find((e) => e.id === id)).filter((e) => e && vale(e)), pon = (id, nombre, ids) => { const e = de(ids); if (e.length) l.unshift({ g: { id, nombre }, e }); };
    pon(REC, "Recientes", recientes); pon(FAV, "Favoritos", S.favs || []); pon(MIA, "Mi clase", S.mia || []); return l;
  }
  // Con muchas escenas (180 en 19 grupos) no se pintan todas: arriba, una pestaña por grupo (se abre por el de la escena puesta) y un buscador
  // que mira en todos los grupos a la vez. Lo que cuenta el visor solo repinta la lista si cambia algo de lo que enseña, y nunca la casilla de buscar.
  let escG = "", escQ = "", escCaja = null, escVisto = "", nCat = 0;
  const llano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), huellaE = () => JSON.stringify([nCat, S.esc, S.iVar, S.favs, S.mia, S.permiso, soloPerm, escG === REC ? recientes : 0]);
  function abreEscenas(g, busca) {
    montaHoja("escenas", "Escenas"); escCaja = null; escQ = "";
    if (!cat.length) { cuerpo.append(el("p", { textContent: enlazado ? "El visor todavía no ha mandado las escenas." : "Todavía no hay enlace con la pantalla." })); return; }
    const mia = escena(), gs = porGrupos(), suyo = gs.find((q) => !especial(q.g.id) && q.e.includes(mia)); escG = typeof g === "string" ? g : gs.length > 1 ? "*grupos" : suyo ? suyo.g.id : "*todas";      // de entrada, los grupos en tarjetas
    const b = el("input", { type: "search", placeholder: "Buscar en las " + cat.filter((e) => e.grupo !== "catalogo").length + " escenas", autocomplete: "off", spellcheck: false, enterKeyHint: "search", style: "width:100%;height:42px;margin:0 0 8px;padding:6px 12px;font:500 16px system-ui,sans-serif;color:var(--texto);background:var(--fondo);border:1px solid var(--linea);border-radius:10px;-webkit-user-select:text;user-select:text" });
    b.setAttribute("aria-label", "Buscar escenas"); let tB = 0; b.addEventListener("input", () => { clearTimeout(tB); tB = setTimeout(() => { escQ = b.value; pintaEscenas(); cuerpo.scrollTop = 0; }, 120); }); b.addEventListener("keydown", (e) => { if (e.key === "Enter") b.blur(); });
    escCaja = el("div"); if (cat.length > 12) cuerpo.append(b); cuerpo.append(escCaja); pintaEscenas(); cuerpo.scrollTop = 0; if (busca) { b.focus(); return; }
    const viva = [...chips.children].find((x) => x.getAttribute("aria-pressed") === "true"); if (viva && viva.scrollIntoView) viva.scrollIntoView({ inline: "center", block: "nearest" });
    const puesta = cuerpo.querySelector('button[aria-current="true"]'); if (puesta && puesta.scrollIntoView) puesta.scrollIntoView({ block: "center" });      // que se vea la escena que está puesta
  }
  function refrescaEscenas() { if (!escCaja) { if (cat.length) abreEscenas(); } else if (huellaE() !== escVisto) pintaEscenas(); }
  function pintaEscenas() {
    escVisto = huellaE(); const y = cuerpo.scrollTop, xC = chips.scrollLeft, gs = porGrupos(), pal = llano(escQ).split(/\s+/).filter(Boolean); escCaja.textContent = ""; chips.textContent = "";
    const deF = escG.startsWith("*f:") ? escG.slice(3) : ""; if (escG !== "*todas" && escG !== "*grupos" && !(deF && porFam(gs).some((x) => x.f.id === deF)) && !gs.some((q) => q.g.id === escG)) escG = "*todas";      // se ha quitado la última favorita, por ejemplo
    const abre = (id) => { escG = id; escQ = ""; const b = cuerpo.querySelector("input"); if (b) b.value = ""; pintaEscenas(); cuerpo.scrollTop = 0; const p = chips.querySelector('[aria-pressed="true"]'); if (p) p.scrollIntoView({ inline: "center", block: "nearest" }); }, tarjetas = (escG === "*grupos" || !!deF) && !pal.length, suya = fams.length ? deF || ((gs.find((q) => q.g.id === escG) || { g: {} }).g.fam || "") : "";
    chips.hidden = gs.length < 2; if (gs.length > 1) for (const [id, n, m] of [["*grupos", fams.length ? "Inicio" : "Grupos", ""], ["*todas", "Todas", cat.filter((e) => e.grupo !== "catalogo").length], ...(suya ? [["*f:" + suya, "Todo: " + (fams.find((f) => f.id === suya) || {}).nombre, ""]] : []), ...(tarjetas && !deF ? [] : (suya ? gs.filter((q) => q.g.fam === suya) : sueltos(gs)).map((q) => [q.g.id, (q.g.id === FAV ? "★ " : q.g.id === MIA ? "✓ " : "") + nomG(q.g), q.e.length]))]) chips.append(pulsa((n + " " + m).trim(), () => abre(id), !pal.length && id === escG));
    if (conPermiso()) { const q = permisos.find((p) => p.id === S.permiso), b = pulsa((soloPerm ? "✓ " : "") + "Con este permiso (" + (q ? q.nombre.toLowerCase() : S.permiso) + ")", () => { soloPerm = !soloPerm; pintaEscenas(); }, soloPerm); b.style.margin = "0 0 8px"; escCaja.append(b); }
    if (tarjetas) {      // una tarjeta por grupo, con su dibujo; marcada, la de la escena que está puesta
      const mia = escena(), r = el("div", { className: "tarjetas" }); escCaja.append(r);
      if (fams.length && !deF) for (const x of porFam(gs)) { const b = el("button", { type: "button", className: "tarjeta" + (mia && x.gs.some((q) => q.e.includes(mia)) ? " puesta" : "") }); b.innerHTML = icoDe(icoFam(x.f)); b.append(el("span", { textContent: x.f.nombre }), el("small", { textContent: nF(x) + " escenas" })); b.addEventListener("click", () => abre("*f:" + x.f.id)); r.append(b); }
      for (const q of deF ? gs.filter((z) => z.g.fam === deF) : sueltos(gs)) { const b = el("button", { type: "button", className: "tarjeta" + (especial(q.g.id) ? " mias" : "") + (!especial(q.g.id) && mia && q.e.includes(mia) ? " puesta" : "") }); b.innerHTML = icoDe(icoGrupo(q.g)); b.append(el("span", { textContent: q.g.nombre || q.g.id }), el("small", { textContent: q.e.length + (q.e.length === 1 ? " escena" : " escenas") })); b.addEventListener("click", () => abre(q.g.id)); r.append(b); }
      cuerpo.scrollTop = y; return;
    }
    let hay = 0; for (const q of gs) {
      if (pal.length ? especial(q.g.id) : escG === "*todas" || escG === "*grupos" || deF ? especial(q.g.id) : escG !== q.g.id) continue;      // buscando, cada escena sale una sola vez
      const es = pal.length ? q.e.filter((e) => { const s = llano([e.id, e.titulo, e.corto, q.g.nombre, ...e.variantes.map((v) => v.n)].join(" ")); return pal.every((p) => s.includes(p)); }) : q.e; if (!es.length) continue; hay += es.length;
      if (gs.length > 1) { const c = el("div", { className: "grupoT" }); c.innerHTML = icoDe(icoGrupo(q.g)); c.append(el("span", { textContent: q.g.nombre || q.g.id })); escCaja.append(c); }
      for (const e of es) {
        const fila = el("div", { className: "fila" }), boton = (v, i) => { const si = e.id === S.esc && i === S.iVar, b = pulsa((v.ok == null ? "" : v.ok ? "✓ " : "✗ ") + v.n, () => { canal.manda({ t: "escena", id: e.id, v: i }); cierraHoja(); }, si); if (si) b.setAttribute("aria-current", "true"); if (v.ok != null) b.classList.add(v.ok ? "bien" : "mal"); return b; };
        const vs = e.variantes.map((v, i) => [v, i]), bien = vs.filter(([v]) => v.ok !== false), mal = vs.filter(([v]) => v.ok === false);
        for (let k = 0; k < Math.max(bien.length, mal.length); k++) fila.append(bien[k] ? boton(...bien[k]) : el("span"), mal[k] ? boton(...mal[k]) : el("span"));
        const dib = el("span", { style: "flex:none;margin:0 2px 0 -4px" }); dib.innerHTML = mini(e.id); const tit = [el("b", { textContent: e.n ? e.n + " · " : "" }), e.titulo || e.corto || "", el("small", { textContent: e.grupo === "propios" ? "caso propio, sin revisar" : e.id })];
        if (conPermiso() && typeof e.pm === "string" && !e.pm.split(" ").includes(S.permiso)) tit.push(el("small", { textContent: " · no se ofrece con este permiso", style: "color:#ffcf7a" }));
        const lados = [...(S.mia ? [botonMia(e, q.g.id === MIA)] : []), ...(S.favs ? [estrella(e, q.g.id === FAV)] : [])];
        escCaja.append(el("h3", { style: "display:flex;align-items:center;gap:8px" }, dib, el("span", { style: "flex:1;min-width:0" }, ...tit), ...lados), fila);
      }
    }
    lupa(cuerpo, { nombre: (id) => { const e = cat.find((x) => x.id === id); return e ? e.titulo || e.corto : ""; } });
    if (!hay) escCaja.append(el("p", { textContent: "Ninguna escena con «" + escQ.trim() + "»." }));
    const dif = altoFav ? cuerpo.scrollHeight - altoFav : 0; altoFav = 0; cuerpo.scrollTop = Math.max(0, y + dif); chips.scrollLeft = xC;
  }
  const hojaT = creaHojaTaller({ viaje: () => modos.abreModos("viaje"), el, pulsa, cuerpo, chips, montaHoja, cierraHoja, S, manda: (m) => canal.manda(m), viva: () => (hoja.hidden ? "" : hojaViva) });      // las guías del Taller (mando_taller.js)
  function abrePermiso() {
    montaHoja("permiso", "Permisos"); for (const q of permisos) { const h = el("h3", { style: "display:flex;align-items:center;gap:8px" }); h.innerHTML = '<span style="width:28px;height:28px;flex:none">' + icoDe(ICO["p_" + q.id] ? "p_" + q.id : "p_B") + "</span>"; h.append(el("span", { textContent: q.corto + " · " + q.nombre + (q.id === S.permiso ? " (puesto)" : "") })); cuerpo.append(h, el("p", { textContent: q.lin })); }
    if (S.permisoNo) cuerpo.append(el("h3", { textContent: "Esta escena" }), el("p", { textContent: S.permisoNo + " Se ve con su vehículo de siempre." }));
    cuerpo.append(el("p", { textContent: "Reglamento General de Conductores, art. 4 (BOE). " + AVISO }));
  }
  // ---------- Señales ----------
  // Las familias llegan con el catálogo; los nombres se piden la primera vez que se abre el menú y los dibujos los pinta el propio teléfono con senales.js, que baja solo
  // los trazados de la familia que se está mirando. Al tocar una se abre su caso en la pantalla.
  const ESTA = -2;      // la familia «En esta escena»: las que hay en la calle ahora mismo
  let enEscV = "", senF = [], senL = null, senFam = -1, senQ = "", senCaja = null, senPide = "", senMod = null; const senDib = new Map(), VACIA = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E", verCod = (c) => c.replace("-excepto", " excepto");
  const pideSen = () => { if (!senL) canal.manda({ t: "senLista" }); }, pasaSenal = (d) => { const q = S.sen; if (!q) return; if (!(d < 0 ? q.ant : q.sig)) { tostada(d < 0 ? "Es la primera de todas." : "Es la última de todas.", "", 2500); return; } canal.manda({ t: "senPaso", d }); };
  const abreCasoSen = (cod, id) => canal.manda({ t: "senal", cod, id }), tocaSen = (cod) => { abreCasoSen(cod); abreFicha(cod); };      // al tocar una señal: su ejemplo en la pantalla y su ficha en el teléfono
  const deFam = (f) => (f === ESTA ? S.enEsc || [] : senL && senL[f]);
  function refrescaEnEsc() {      // otra escena, u otras señales: lo que esté abierto se pone al día
    const k = JSON.stringify(S.enEsc || []) + S.volver; if (k === enEscV) return; enEscV = k; if (hojaViva === "senales" && senFam < 0) pintaSenales(); if (hojaViva === "senFicha") pintaVolver();
    if (fan && fan.fSen === ESTA && !fan.gesto) { if ((S.enEsc || []).length) { fan.items = itemsFam(ESTA); fan.sobre = -1; pintaFan(); } else cierraFan(); }
  }
  const vuelve = () => { canal.manda({ t: "senVolver" }); cierraHoja(); };
  function pintaVolver() { const b = cuerpo.querySelector(".senVolver"); if (b) b.hidden = !S.volver; }
  // Pone el dibujo en una imagen en cuanto está; cada uno se pinta una sola vez.
  function ponDibujo(im, cod, op, px) {
    const k = cod + "|" + (px || 128) + "|" + JSON.stringify(op || 0), ya = senDib.get(k); im.dataset.sen = k; if (typeof ya === "string") { im.src = ya; return; } im.src = VACIA;
    (ya || (senDib.set(k, (senMod ||= import("./senales.js?v=" + VERSION_MANDO)).then((q) => q.lienzo(cod, px || 128, op || {}).lista).then((c) => { const u = c.toDataURL(); senDib.set(k, u); return u; })), senDib.get(k))).then((u) => { if (im.dataset.sen === k) im.src = u; }).catch(() => { senDib.delete(k); });
  }
  const dibFan = () => { if (fan) for (const q of fan.pos) if (q.it.sen) ponDibujo(q.b.querySelector("img"), q.it.sen); };
  const dibCuando = () => queueMicrotask(dibFan);      // la bandeja se pinta entera de una vez: los dibujos se ponen justo después
  const itemSen = ([cod, nombre]) => ({ t: verCod(cod) + " " + nombre, img: VACIA, cl: "sen", sen: cod, puesto: !!S.sen && S.sen.cod === cod, h: () => tocaSen(cod) });
  function itemsFam(f) {
    dibCuando(); const l = deFam(f); if (!l) return [{ t: "Cargando…", i: "reloj", apagado: true }]; const i = S.sen && S.sen.f === f ? Math.max(0, Math.min(S.sen.i - 6, l.length - 19)) : 0, v = l.length <= 20 ? l : l.slice(i, i + 19);      // en la bandeja caben unas veinte (las de alrededor de la puesta); el resto, en la lista
    return [...v.map(itemSen), ...(v.length < l.length ? [{ t: "Las " + l.length, i: "lista", h: () => abreSenales(f) }] : [])];
  }
  const itemsSen = () => { pideSen(); dibCuando(); return [{ t: "Buscar", i: "lupa", h: () => abreSenales(-1, true) }, ...((S.enEsc || []).length ? [{ t: "En esta escena", img: VACIA, cl: "sen", sen: S.enEsc[0][0], sub: () => { setTimeout(() => { if (fan) fan.fSen = ESTA; }); return itemsFam(ESTA); } }] : []), ...senF.map(([nombre, , muestra], f) => ({ t: nombre, img: VACIA, cl: "sen", sen: muestra, puesto: !!S.sen && S.sen.f === f, sub: () => { setTimeout(() => { if (fan) fan.fSen = f; }); return itemsFam(f); } })), { t: "Lista", i: "lista", h: () => abreSenales() }]; };
  // La tarjeta de la señal abierta: dibujo y nombre, con la anterior y la siguiente a los lados. Al tocar el dibujo sale qué significa.
  function pintaSenal() {
    const q = S.sen, c = $("senal"); c.hidden = !q; document.body.classList.toggle("conSenal", !!q); if (!q) return; ponDibujo(c.querySelector("img"), q.cod, opSen(q), 192); c.querySelector("b").textContent = verCod(q.cod); c.querySelector("small").textContent = q.nombre; $("senAnt").disabled = !q.ant; $("senSig").disabled = !q.sig; $("senVol").hidden = !S.volver; document.body.classList.toggle("conVolver", !!S.volver);
    if (hojaViva === "senales" && senCaja) for (const b of senCaja.querySelectorAll("[data-k]")) b.classList.toggle("puesta", b.dataset.k === q.cod);
  }
  const opSen = (q) => ({ ...(q.tx ? { texto: q.tx, ...(q.cod === "S-860" ? { letrero: q.tx } : {}) } : {}), ...(q.obra ? { obra: true } : {}) });
  $("senAnt").addEventListener("click", () => pasaSenal(-1)); $("senSig").addEventListener("click", () => pasaSenal(1)); $("senVol").addEventListener("click", vuelve); $("senFicha").addEventListener("click", () => { if (S.sen) abreFicha(S.sen.cod); });
  function abreFicha(cod) { senPide = cod; montaHoja("senFicha", verCod(cod)); cuerpo.append(el("p", { textContent: "Cargando…" })); canal.manda({ t: "senFicha", cod }); }
  function pintaFicha(f) {
    cuerpo.textContent = ""; const im = el("img", { className: "senGrande", alt: "" }), q = S.sen && S.sen.cod === f.cod ? S.sen : null; ponDibujo(im, f.cod, q ? opSen(q) : {}, 360); cuerpo.append(im, el("h3", { textContent: verCod(f.cod) + ". " + texto(f.nombre) }), el("p", { textContent: texto(f.texto) }));
    { const b = pulsa("‹ Volver a donde estaba", vuelve); b.classList.add("senVolver"); b.style.cssText = "width:100%;margin:0 0 10px;background:var(--acento);color:#14171a;font-weight:600"; cuerpo.insertBefore(b, cuerpo.firstChild); pintaVolver(); }
    for (const [i, k] of lista(f.casos).entries()) { if (i === 1) cuerpo.append(el("div", { className: "grupoT" }, el("span", { textContent: "Más casos sobre esto" }))); cuerpo.append(el("div", { className: "fila" }, pulsa(i ? texto(k.titulo) : k.propio ? "Ver el caso" : texto(k.titulo), () => { abreCasoSen(f.cod, k.id); cierraHoja(); }, k.id === S.esc))); }
    if ((S.enEsc || []).length) cuerpo.append(el("div", { className: "fila" }, pulsa("Las de esta escena", () => abreSenales(ESTA)))); const fam = q ? q.f : senL ? senL.findIndex((l) => l.some((x) => x[0] === f.cod)) : -1; if (fam >= 0) cuerpo.append(el("div", { className: "fila" }, pulsa("Todas las de esta familia", () => abreSenales(fam)))); cuerpo.scrollTop = 0;
  }
  // La hoja: arriba las familias en tarjetas; dentro, sus señales con el dibujo. El buscador mira en todas («205», «altura»).
  const senVen = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { senVen.unobserve(e.target); ponDibujo(e.target, e.target.dataset.c); } }, { rootMargin: "250px" });
  function abreSenales(f, busca) {
    montaHoja("senales", "Señales"); senCaja = null; senQ = ""; senFam = typeof f === "number" ? f : S.sen ? S.sen.f : -1; pideSen();
    if (!senF.length) { cuerpo.append(el("p", { textContent: enlazado ? "Esta pantalla no tiene el menú de señales." : "Todavía no hay enlace con la pantalla." })); return; }
    const b = el("input", { type: "search", placeholder: "Buscar: 205, altura, ceda…", autocomplete: "off", spellcheck: false, enterKeyHint: "search", style: "width:100%;height:42px;margin:0 0 8px;padding:6px 12px;font:500 16px system-ui,sans-serif;color:var(--texto);background:var(--fondo);border:1px solid var(--linea);border-radius:10px;-webkit-user-select:text;user-select:text" }); b.setAttribute("aria-label", "Buscar señales");
    let tB = 0; b.addEventListener("input", () => { clearTimeout(tB); tB = setTimeout(() => { senQ = b.value; pintaSenales(); cuerpo.scrollTop = 0; }, 120); }); b.addEventListener("keydown", (e) => { if (e.key === "Enter") b.blur(); });
    senCaja = el("div"); cuerpo.append(b, senCaja); pintaSenales(); cuerpo.scrollTop = 0; if (busca) { b.focus(); return; }
    const viva = chips.querySelector('[aria-pressed="true"]'); if (viva) viva.scrollIntoView({ inline: "center", block: "nearest" }); const p = senCaja.querySelector(".puesta"); if (p) p.scrollIntoView({ block: "center" });
  }
  function pintaSenales() {
    if (!senCaja) return; const xC = chips.scrollLeft, y = cuerpo.scrollTop, q = llano(senQ).trim(), junto = q.replace(/[\s-]/g, ""), pal = q.split(/\s+/), ir = (f) => { senFam = f; senQ = ""; const b = cuerpo.querySelector("input"); if (b) b.value = ""; pintaSenales(); cuerpo.scrollTop = 0; const p = chips.querySelector('[aria-pressed="true"]'); if (p) p.scrollIntoView({ inline: "center", block: "nearest" }); };
    senCaja.textContent = ""; chips.textContent = ""; chips.hidden = false; chips.append(pulsa("Familias", () => ir(-1), !q && senFam === -1)); if ((S.enEsc || []).length) chips.append(pulsa("En esta escena " + S.enEsc.length, () => ir(ESTA), !q && senFam === ESTA)); if (senFam !== -1 || q) senF.forEach(([n, m], f) => chips.append(pulsa(n + " " + m, () => ir(f), !q && senFam === f)));
    const r = el("div", { className: "tarjetas" }); senCaja.append(r);
    const tarjeta = (dib, tit, sub, puesta, h) => { const b = el("button", { type: "button", className: "tarjeta" + (puesta ? " puesta" : "") }), im = el("img", { alt: "", src: VACIA }); im.dataset.c = dib; senVen.observe(im); b.append(im, el("b", { textContent: tit }), el("small", { className: "nom", textContent: sub })); b.addEventListener("click", h); r.append(b); return b; };
    if (senFam === ESTA && !(S.enEsc || []).length) senFam = -1;
    if (!q && senFam === -1) { if ((S.enEsc || []).length) tarjeta(S.enEsc[0][0], "En esta escena", S.enEsc.length + (S.enEsc.length === 1 ? " señal" : " señales"), false, () => ir(ESTA)).classList.add("mias"); senF.forEach(([n, m, mu], f) => tarjeta(mu, n, m + (m === 1 ? " señal" : " señales"), !!S.sen && S.sen.f === f, () => ir(f))); cuerpo.scrollTop = y; return; }
    if (!senL && (q || senFam !== ESTA)) { senCaja.append(el("p", { textContent: "Cargando…" })); return; }
    let l = deFam(senFam) || []; if (q) { l = []; for (const fam of senL) for (const x of fam) { const c = llano(x[0]).replace(/-/g, ""), n = llano(x[1]), k = c === junto || c.slice(1) === junto ? 0 : junto.length > 1 && (c.startsWith(junto) || /^\d/.test(junto) && c.slice(1).startsWith(junto)) ? 1 : pal.every((w) => n.includes(w)) ? 2 : 9; if (k < 9) l.push([k, x]); } l = l.sort((a, b) => a[0] - b[0]).slice(0, 80).map((x) => x[1]); }
    for (const [cod, nombre] of l) tarjeta(cod, verCod(cod), nombre, !!S.sen && S.sen.cod === cod, () => tocaSen(cod)).dataset.k = cod;
    if (!l.length) senCaja.append(el("p", { textContent: "Ninguna señal con «" + senQ.trim() + "»." })); chips.scrollLeft = xC; cuerpo.scrollTop = y;
  }
  // Testigos: las luces del cuadro por colores, con buscador; la ficha se lee en el teléfono y el ejemplo se ve en la pantalla. Los datos y los dibujos los trae el propio teléfono (testigos_datos.js).
  let tesMod = null, tesCaja = null; const traeTes = () => (tesMod ||= import("./testigos_datos.js?v=2")), dibTes = (M, k, px) => el("img", { alt: "", src: M.dibujoTestigo(k, px).toDataURL() });
  function abreTestigos(k) {
    montaHoja("testigos", "Testigos del cuadro"); cuerpo.append(el("p", { textContent: "Cargando…" })); const pide = tesCaja = el("div");
    traeTes().then((M) => {
      if (hojaViva !== "testigos" || tesCaja !== pide) return; cuerpo.textContent = ""; cuerpo.append(tesCaja); if (k && M.TESTIGO[k]) return fichaTes(M, k);
      const b = el("input", { type: "search", placeholder: "Buscar: tortuga, volante, aceite…", autocomplete: "off", spellcheck: false, enterKeyHint: "search", style: "width:100%;height:42px;margin:0 0 8px;padding:6px 12px;font:500 16px system-ui,sans-serif;color:var(--texto);background:var(--fondo);border:1px solid var(--linea);border-radius:10px;-webkit-user-select:text;user-select:text" }); b.setAttribute("aria-label", "Buscar testigos"); const caja = el("div"); tesCaja.append(b, caja);
      const reja = (l) => { const r = el("div", { className: "tarjetas" }); for (const t of l) { const q = el("button", { type: "button", className: "tarjeta" + (S.tes === t.clave ? " puesta" : "") }); q.dataset.k = t.clave; q.append(dibTes(M, t.clave, 112), el("b", { textContent: t.nombre })); q.addEventListener("click", () => abreTestigos(t.clave)); r.append(q); } return r; };
      const pon = () => { caja.textContent = ""; if (b.value.trim()) { const l = M.busca(b.value); caja.append(l.length ? reja(l) : el("p", { textContent: "Ninguna luz con esas palabras. Prueba con lo que ves dibujado." })); return; } for (const f of M.COLORES) caja.append(el("h3", { textContent: f.nombre + ": " + f.lema.toLowerCase() }), el("p", { textContent: f.nota }), reja(M.lista(f.id))); };
      b.addEventListener("input", pon); pon(); cuerpo.scrollTop = 0;
    }).catch(() => { tesMod = null; if (hojaViva === "testigos") { cuerpo.textContent = ""; cuerpo.append(el("p", { textContent: "No se han podido cargar. Prueba otra vez." })); } });
  }
  function fichaTes(M, k) {
    const t = M.TESTIGO[k], d = M.DATOS[k], im = dibTes(M, k, 360), l = M.escenasDe(k), par = (a, b) => [el("h3", { textContent: a }), el("p", { textContent: b })]; im.className = "senGrande"; tesCaja.append(im, el("h3", { textContent: t.nombre }), el("p", { textContent: d.que }), ...par("Qué haces ahora mismo", d.haz), ...par("¿Puedes seguir?", d.seguir), ...par("Si no haces caso", d.si));
    for (const id of l) { const e = cat.find((x) => x.id === id), b = pulsa(l.length > 1 && e ? "Verlo: " + texto(e.titulo) : "Verlo en la pantalla", () => { canal.manda({ t: "testigo", k, id }); cierraHoja(); }, S.esc === id); tesCaja.append(el("div", { className: "fila" }, b)); }
    tesCaja.append(el("div", { className: "fila" }, pulsa("Todas las luces", () => abreTestigos()), ...(S.tesV ? [pulsa("‹ Volver a donde estaba", () => { canal.manda({ t: "tesVolver" }); cierraHoja(); })] : [])), el("p", { textContent: "El dibujo y el color cambian de un coche a otro: manda el manual. Pendiente de revisar por un profesor y por un mecánico." })); cuerpo.scrollTop = 0;
  }
  // La «i» de la cabecera: lo que está pasando en este instante (se pone al día sola mientras la hoja está abierta), la escena, su versión y el resultado.
  function abreInfo() {
    const y = montaHoja("info", "Qué está pasando"), e = escena(), v = e && e.variantes[S.iVar];
    cuerpo.append(el("p", { className: "ahora" + (S.rotMal ? " mal" : ""), textContent: S.rotulo || "En este instante no hay nada que contar." }));
    cuerpo.append(el("h3", { textContent: "Escena" }), el("p", {}, el("b", { textContent: nomEsc(e) || S.esc }), e && S.titulo && S.titulo !== e.corto ? " — " + S.titulo : ""));
    if (v) cuerpo.append(el("p", {}, "Versión: ", el("b", { className: v.ok ? "bien" : "mal", textContent: v.ok ? "bien hecha" : "mal hecha" }), " (" + v.n + ")"));
    if (S.res) cuerpo.append(el("p", {}, "Resultado: ", el("b", { className: S.resMal ? "mal" : "bien", textContent: S.res })));
    cuerpo.append(el("div", { className: "fila", style: "margin-top:8px" }, pulsa("Qué dice la norma", abreNorma), ...(S.golpe ? [pulsa("El golpe", abreGolpe)] : []), ...(S.favs && e ? [pulsa(esFav(e.id) ? "★ En favoritos" : "☆ Guardar en favoritos", () => ponFav(e.id), esFav(e.id))] : []), pulsa("Cerrar", cierraHoja)));
    cuerpo.scrollTop = y;
  }
  const modos = creaHojaModos({ el, pulsa, cuerpo, montaHoja, cierraHoja, S, manda: (m) => canal.manda(m), viva: () => (hoja.hidden ? "" : hojaViva) });      // «Aquí hay 5 fallos» y los demás modos de clase (mando_modos.js)
  // El golpe: lo mismo que la ficha de la pantalla grande. Las cuentas las hace el visor; aquí se escriben y se cambian sus opciones.
  // La reconstrucción (reconstruccion.js): al abrirla, la pantalla vuelve al último instante en que frenar aún lo evitaba. Aquí, la frase y los botones.
  let recVisto = ""; const huellaR = () => JSON.stringify(S.rec), refrescaRecon = () => { if (!S.rec) cierraHoja(); else if (huellaR() !== recVisto) pintaRecon(); };
  function abreRecon() { if (!S.rec) return; if (!S.rec.fase) canal.manda({ t: "recon", q: "empieza" }); pintaRecon(); }
  function pintaRecon() {
    const r = S.rec, y = montaHoja("recon", "Reconstrucción"), q = (o) => () => canal.manda({ t: "recon", q: o }), ya = r.fase === "ahi" || r.fase === "frena"; recVisto = huellaR();
    cuerpo.append(el("p", { className: "ahora", textContent: ya ? texto(r.frase) : r.fase ? "Volviendo atrás…" : "Vuelve hasta el último instante en que frenar lo evitaba." }));
    cuerpo.append(el("div", { className: "fila", style: "margin-top:8px" }, ...(ya ? [pulsa(!r.evita ? "▶ Ver el golpe" : r.fase === "ahi" ? "▶ Frenar aquí" : "↻ Frenar otra vez", q("frena"))] : r.fase ? [] : [pulsa("◀◀ Reconstrucción", q("empieza"))]), ...(r.otro && (ya || !r.fase) ? [pulsa(r.mira ? "Volver a mi vista" : "Desde el otro", q("otro"), !!r.mira)] : []), ...(ya ? [pulsa("Salir", () => { canal.manda({ t: "recon", q: "cierra" }); cierraHoja(); })] : []))); cuerpo.scrollTop = y;
  }
  const LADO_G = { delante: "por delante", detras: "por detrás", izquierda: "por su izquierda", derecha: "por su derecha" }, veces = (g) => (g >= 100 ? "más de 100" : coma(g, g >= 10 ? 0 : 1)); let golpeVisto = "";
  const huellaG = () => JSON.stringify([S.golpe, S.actores.map((a) => [a.id, a.nombre, a.color])]);
  function refrescaGolpe() { if (!S.golpe) cierraHoja(); else if (huellaG() !== golpeVisto) abreGolpe(); }      // solo si ha cambiado algo: así no se repinta con el dedo encima
  function abreGolpe() {
    const G = S.golpe; if (!G) return; const y = montaHoja("golpe", "El golpe"), n = (x) => el("b", { textContent: x }), kmh = (x) => coma(x, 0) + " km/h", manda = (o) => () => canal.manda({ t: "golpe", ...o }); golpeVisto = huellaG();
    cuerpo.append(el("p", { className: "ahora mal", textContent: G.nombre || "Golpe" }), G.cab ? el("p", { textContent: texto(G.cab) }) : el("p", {}, "Se dan a ", n(kmh(G.vRel)), " · ", n(coma(G.kJ, 0) + " kJ"), " que se van en deformar."));
    const negritas = (s) => texto(s).split(/<\/?b>/).map((x, i) => (i % 2 ? n(x) : x));      // las frases que ya vienen escritas traen las cifras entre <b> y </b>; lo demás se escribe como texto, nunca como HTML
    for (const r of [G.a, G.b]) {
      if (r.txt) { const a = actor(r.id) || {}, nf = r.fijo ? texto(r.fijo.nombre) : ""; cuerpo.append(r.fijo ? el("h3", { textContent: nf.charAt(0).toUpperCase() + nf.slice(1) }) : el("h3", {}, el("span", { textContent: "● ", style: "color:" + (a.color || "#9fb6d0") }), n(a.nombre || r.id), a.tipo ? " · " + String(a.tipo).toLowerCase() : ""), el("p", {}, ...negritas(r.txt))); continue; }      // una caída o un vuelco
      if (r.fijo) { cuerpo.append(el("h3", { textContent: texto(r.fijo.nombre) }), el("p", { textContent: texto(r.fijo.txt) })); continue; }      // farola, árbol, muro…
      const a = actor(r.id) || {}, p = el("p", {});
      if (r.blando && r.conFijo) p.append("Iba a ", n(kmh(r.v)), ". No lleva carrocería que le proteja: todo el golpe es para su cuerpo.");
      else if (r.blando) p.append((r.blando === 2 ? "Recibe el golpe " : "Le da ") + (r.deBlando ? "el otro" : "un vehículo") + " que va a ", n(kmh(r.vDa)), ". No lleva carrocería que le proteja: todo el golpe es para su cuerpo.");
      else {
        p.append("Iba a ", n(kmh(r.v)), (r.atras ? " marcha atrás" : "") + " y el golpe le llega " + (LADO_G[r.lado] || "de lado") + ". Cambia de velocidad de golpe en ", n(kmh(r.dv)));
        if (r.dv >= 8) p.append(": para quien va dentro, como caer desde ", n(coma(r.caida, 1) + " m"), " de altura");
        if (r.dv < 4) p.append(". Dentro apenas se nota.");
        else if (G.cint) p.append(". Con el cinturón puesto, el cuerpo se frena a la vez que el coche: durante un instante pesa unas ", n(veces(r.gCon) + " veces"), " más.");
        else p.append(". Sin cinturón, el cuerpo sigue a " + kmh(r.dv) + " hasta dar contra el volante, el salpicadero o el cristal: ahí pesa unas ", n(veces(r.gSin) + " veces"), " más, y en un solo punto.");
      }
      cuerpo.append(el("h3", {}, el("span", { textContent: "● ", style: "color:" + (a.color || "#9fb6d0") }), n(a.nombre || r.id), a.tipo ? " · " + String(a.tipo).toLowerCase() : ""), p);
    }
    const tres = (l) => el("div", { className: "talla3" }, ...l.map(([t, si, o]) => { const b = pulsa(t, manda(o), si); if (si) b.classList.add("puesto"); return b; }));
    if (G.opc) {
      cuerpo.append(el("h3", { textContent: "Quien va dentro" }), tres([["Con cinturón", !!G.cint, { cint: true }], ["Sin cinturón", !G.cint, { cint: false }]]));
      if (G.opc === 1) cuerpo.append(el("h3", { textContent: "Bulto suelto" }), tres([0, 10, 25].map((k) => [k ? k + " kg" : "No", G.carga === k, { carga: k }])));
      if (G.opc === 1 && typeof G.nino === "string") cuerpo.append(el("h3", { textContent: "Niño" }), tres([["", "No"], ["si", "Con sillita"], ["sin", "Sin sillita"]].map(([k, t]) => [t, G.nino === k, { nino: k }])));      // un visor antiguo no manda estas dos
      if (G.opc === 1 && typeof G.sobre === "number") cuerpo.append(el("h3", { textContent: "Sobrecarga" }), tres([0, 300].map((k) => [k ? k + " kg" : "No", G.sobre === k, { sobre: k }])));
    }
    if (G.bulto && texto(G.bulto.txt)) cuerpo.append(el("p", { textContent: texto(G.bulto.txt) })); else if (G.bulto) cuerpo.append(el("p", {}, "Un bulto suelto de " + G.bulto.kg + " kg sigue hacia delante a ", n(kmh(G.bulto.v)), ": llega a quien tenga delante como si le cayera desde ", n(coma(G.bulto.caida, 1) + " m"), "."));
    const N = G.dNino, X = G.dSobre;
    if (N) cuerpo.append(el("p", {}, texto(N.txt) + (!N.sillita && N.v >= 8 ? " Para sujetar en brazos a un niño de " + N.kg + " kg habría que aguantar unos " + coma(N.brazos, 0) + " kg." : "") + " ", el("small", { textContent: texto(N.aviso) })));
    if (X) cuerpo.append(el("p", {}, "Con " + X.kg + " kg de más, frenar a fondo desde " + kmh(X.v) + " pasa de " + coma(X.d0, 1) + " a ", n(coma(X.d, 1) + " m"), ". ", el("small", { textContent: texto(X.aviso) })));
    cuerpo.append(el("h3", { textContent: "En la pantalla grande" }), tres([["Ir al golpe", false, { ir: 1 }], ["Abolladura", !!G.abolla, { abolla: !G.abolla }], ["Ver la ficha", !!G.ficha, { ficha: !G.ficha }], ...(G.dentro === undefined ? [] : [["Ver dentro", !!G.dentro, { dentro: !G.dentro }]])]));
    for (const q of lista(G.notas)) cuerpo.append(el("p", {}, texto(q.txt) + " ", el("small", { textContent: texto(q.de) })));
    if (G.aviso) cuerpo.append(el("p", {}, el("small", { textContent: G.aviso })));
    cuerpo.scrollTop = y;
  }
  // Adelantar o retrasar la llegada de cada vehículo: la escena se vuelve a calcular y cambia lo que pasa.
  function abreDesf() {
    montaHoja("desf", "¿Y si…? Adelantar o retrasar"); const texto = (d) => (d === 0 ? "previsto" : coma(Math.abs(d), 1) + (d > 0 ? " s antes" : " s después"));
    cuerpo.append(el("p", { textContent: "Mueve la llegada de cada vehículo y la escena se vuelve a calcular: así se ve qué pasa si llega antes o después." }));
    for (const a of S.actores) { const v0 = +S.des[a.id] || 0, r = el("input", { type: "range", min: -4, max: 4, step: 0.1, value: v0 }), o = el("output", { textContent: texto(v0) }); let tE = 0;
      r.addEventListener("input", () => { const d = +r.value; o.textContent = texto(d); clearTimeout(tE); tE = setTimeout(() => canal.manda({ t: "desf", id: a.id, d }), 70); });
      cuerpo.append(el("div", { className: "talla" }, el("span", { textContent: a.nombre, style: "color:" + a.color }), r, o)); }
    cuerpo.append(el("div", { className: "fila", style: "margin-top:8px" }, pulsa("Todo como estaba previsto", () => { canal.manda({ t: "desfCero" }); setTimeout(() => { if (hojaViva === "desf") abreDesf(); }, 450); })));
  }
  // Ajustes del ambiente: cuatro deslizadores de 0 a 2 (en el centro, 1, como viene). Mientras se arrastra se manda con calma, como mucho una vez cada 90 ms.
  const AJUSTES = [["brillo", "Brillo general"], ["farolas", "Farolas"], ["sol", "Sol"]], pct = (v) => Math.round(v * 100) + " %"; let ajEl = {};
  // Cuánto llueve, graniza, hay de niebla o nieva: de nada a mucho, a cualquier hora y mezclando los que se quiera. En la pantalla cambia mientras se arrastra.
  const TIEMPOS = [["lluvia", "Lluvia"], ["granizo", "Granizo"], ["niebla", "Niebla"], ["nieve", "Nieve"]], pctT = (v) => v > 0.005 ? Math.round(v * 100) + " %" : "nada"; let tiEl = {};
  function abreTiempo() {
    montaHoja("tiempo", "Lluvia, granizo, niebla y nieve"); tiEl = {};
    for (const [k, nombre] of TIEMPOS) {
      const v0 = entre(num(S.tiempo[k], 0), 0, 1), r = el("input", { type: "range", min: 0, max: 1, step: 0.05, value: v0 }), o = el("output", { textContent: pctT(v0) }), q = tiEl[k] = { r, o, toca: 0 }; let tE = 0, ult = 0; r.setAttribute("aria-label", "Cantidad de " + nombre.toLowerCase());
      const manda = () => { clearTimeout(tE); tE = 0; ult = performance.now(); canal.manda({ t: "tiempo", q: { [k]: +(+r.value).toFixed(2) } }); };
      r.addEventListener("input", () => { q.toca = performance.now(); o.textContent = pctT(+r.value); if (!tE) tE = setTimeout(manda, Math.max(0, 90 - (performance.now() - ult))); });
      r.addEventListener("change", () => { q.toca = performance.now(); manda(); });
      cuerpo.append(el("div", { className: "talla ancha" }, el("span", { textContent: nombre }), r, o));
    }
    cuerpo.append(el("div", { className: "fila" }, pulsa("Tiempo como venía", () => canal.manda({ t: "tiempoSuyo" }))));
    cuerpo.append(el("p", { textContent: (S.suelo ? S.suelo + ". " : "") + "Cuanto más llueve o nieva, menos agarra el suelo y más metros hacen falta para parar: el caso se vuelve a calcular. Cifras orientativas." }));
    cuerpo.append(el("div", { className: "fila", style: "margin-top:8px" }, pulsa("Despejado", () => { canal.manda({ t: "tiempo", q: DESPEJA }); for (const k in tiEl) { tiEl[k].r.value = 0; tiEl[k].o.textContent = pctT(0); tiEl[k].toca = 0; } }), pulsa("Listo", cierraHoja)));
  }
  const DESPEJA = { lluvia: 0, granizo: 0, niebla: 0, nieve: 0 };
  // La luna del coche: agua, suciedad, grasa, escarcha, vaho y escobilla gastada, con los limpias. Solo se nota en la pantalla mirando desde dentro.
  const LUNAS = [["agua", "Agua"], ["sucio", "Suciedad"], ["pelicula", "Grasa por dentro"], ["escarcha", "Escarcha"], ["vaho", "Vaho"], ["desgaste", "Escobilla gastada"]]; let luEl = {}, luBot = [], luMoto = false;
  function abreLuna() {
    const mv = !!S.visera; montaHoja("luna", mv ? "Visera del casco" : "Parabrisas"); luEl = {}; luBot = []; luMoto = mv; const C = () => S.cristal || {};
    if (mv) {      // en moto: qué casco, y la pantalla cerrada, con una rendija o subida
      const Z = () => S.visera || {}, bo = (t, q, f) => { const b = pulsa(t, () => canal.manda({ t: "visera", q: typeof q === "function" ? q() : q })); luBot.push([b, f]); return b; }, con = () => Z().c !== "sin", s = () => num(Z().s, 0);
      cuerpo.append(el("div", { className: "fila" }, bo("Casco integral", { casco: "integral" }, () => Z().c === "integral"), bo("Abierto con pantalla", { casco: "jet" }, () => Z().c === "jet"), bo("Abierto sin pantalla", { casco: "sin" }, () => Z().c === "sin")));
      cuerpo.append(el("div", { className: "fila", style: "margin:8px 0" }, bo("Bajar visera", { a: 0 }, () => con() && s() < 0.04), bo("Rendija", { a: 0.18 }, () => con() && s() >= 0.04 && s() <= 0.8), bo("Subir visera", { a: 1 }, () => con() && s() > 0.8), bo("Tintada", () => ({ tinte: num(Z().t, 0) > 0.3 ? 0 : 1 }), () => num(Z().t, 0) > 0.3), bo("Casco como venía", null, () => !Z().mano)));
    }
    for (const [k, nomL] of LUNAS) { const nombre = mv && k === "desgaste" ? "Arañazos" : nomL;
      const v0 = entre(num(C()[k], 0), 0, 1), r = el("input", { type: "range", min: 0, max: 1, step: 0.05, value: v0 }), o = el("output", { textContent: pctT(v0) }), q = luEl[k] = { r, o, toca: 0 }; let tE = 0, ult = 0; r.setAttribute("aria-label", nombre + " en el parabrisas");
      const manda = () => { clearTimeout(tE); tE = 0; ult = performance.now(); canal.manda({ t: "cristal", q: { [k]: +(+r.value).toFixed(2) } }); };
      r.addEventListener("input", () => { q.toca = performance.now(); o.textContent = pctT(+r.value); if (!tE) tE = setTimeout(manda, Math.max(0, 90 - (performance.now() - ult))); });
      r.addEventListener("change", () => { q.toca = performance.now(); manda(); });
      cuerpo.append(el("div", { className: "talla ancha" }, el("span", { textContent: nombre }), r, o));
    }
    const lim = (mv ? [["Sin limpiar", 0], ["Con el guante", 1], ["Más a menudo", 2]] : [["Limpias parado", 0], ["Lento", 1], ["Rápido", 2]]).map(([t, n]) => { const b = pulsa(t, () => canal.manda({ t: "cristal", q: { limpia: n } })); luBot.push([b, () => num(C().limpia, 0) === n]); return b; });
    const hu = pulsa("Solo un hueco", () => canal.manda({ t: "cristal", q: { hueco: !C().hueco } })); luBot.push([hu, () => !!C().hueco]);
    cuerpo.append(el("div", { className: "fila", style: "margin-top:8px" }, ...lim), el("div", { className: "fila", style: "margin-top:8px" }, hu, pulsa("Limpio", () => canal.manda({ t: "cristalCero", limpio: true })), pulsa("Como venía", () => canal.manda({ t: "cristalCero" }))));
    cuerpo.append(el("p", { textContent: "Se ve en la pantalla mirando desde dentro: por el parabrisas o, en moto, por la visera." }), el("div", { className: "fila" }, ...(dentro() ? [] : [pulsa("Ver desde dentro", () => { canal.manda({ t: "modo", m: "dentro" }); cierraHoja(); })]), pulsa("Listo", cierraHoja))); refrescaLuna();
  }
  // La vista del conductor (vista_ojos.js): astigmatismo, miopía, cataratas… cada una con su nivel
  let ojEl = {}, ojBot = [], ojDice = null; const O = () => S.ojos || SANO, pide = () => S.pideVista || 0.5;
  function abreOjos() {
    montaHoja("ojos", "Vista del conductor"); ojEl = {}; ojBot = [];
    for (const p of PROBLEMAS) {
      const v0 = entre(num(O()[p.k], 0), 0, 1), r = el("input", { type: "range", min: 0, max: 1, step: 0.02, value: v0 }), o = el("output"), q = ojEl[p.k] = { r, o, p, toca: 0 }; let tE = 0, ult = 0; r.setAttribute("aria-label", p.n);
      const manda = () => { clearTimeout(tE); tE = 0; ult = performance.now(); canal.manda({ t: "vista", q: { [p.k]: +(+r.value).toFixed(2) } }); };
      r.addEventListener("input", () => { q.toca = performance.now(); o.textContent = p.sub || +r.value > 0.004 ? p.txt(+r.value) : "no"; if (!tE) tE = setTimeout(manda, Math.max(0, 90 - (performance.now() - ult))); });
      r.addEventListener("change", () => { q.toca = performance.now(); manda(); }); q.f = el("div", { className: "talla ancha", title: p.que }, el("span", { textContent: p.n }), r, o); cuerpo.append(q.f);
    }
    const bot = (t, m, f) => { const b = pulsa(t, () => canal.manda(m())); ojBot.push([b, f]); return b; };
    cuerpo.append(el("div", { className: "fila", style: "margin-top:8px" }, bot("Con gafas", () => ({ t: "vista", q: { gafas: !O().gafas } }), () => O().gafas), bot("Mitad y mitad", () => ({ t: "vista", q: { mitad: !O().mitad } }), () => O().mitad)),
      el("div", { className: "fila", style: "margin-top:8px" }, bot("Ve bien", () => ({ t: "vista", q: { ...SANO } }), () => !malVe(O())), bot("Como venía", () => ({ t: "vistaCero" }), () => !O().mano)), ojDice = el("p"),
      el("p", { textContent: "Las gafas corrigen los cuatro primeros problemas. Es una idea aproximada: cada persona ve distinto y no sirve para saber si tú ves bien." }), el("div", { className: "fila" }, ...(dentro() ? [] : [pulsa("Ver desde dentro", () => { canal.manda({ t: "modo", m: "dentro" }); cierraHoja(); })]), pulsa("Listo", cierraHoja))); refrescaOjos();
  }
  function refrescaOjos() {
    const a = performance.now(), c = O(); for (const k in ojEl) { const q = ojEl[k], v = entre(num(c[k], 0), 0, 1); if (a - q.toca > 700 && document.activeElement !== q.r) q.r.value = v; if (a - q.toca > 700) q.o.textContent = q.p.sub || v > 0.004 ? q.p.txt(v) : "no"; if (q.p.sub) q.f.hidden = !(num(c[q.p.sub], 0) > 0.004); }
    for (const [b, f] of ojBot) b.classList.toggle("on", !!f()); if (ojDice) ojDice.textContent = juicio({ ...SANO, ...c }, pide());
  }
  function refrescaLuna() {
    if (luMoto !== !!S.visera) { abreLuna(); return; }
    const a = performance.now(), c = S.cristal || {}; for (const k in luEl) { const q = luEl[k], v = entre(num(c[k], 0), 0, 1); if (a - q.toca > 700 && document.activeElement !== q.r) { q.r.value = v; q.o.textContent = pctT(v); } }
    for (const [b, f] of luBot) b.classList.toggle("on", !!f());
  }
  function refrescaTiempo() {
    const a = performance.now(); for (const k in tiEl) { const q = tiEl[k], v = entre(num(S.tiempo[k], 0), 0, 1); if (a - q.toca > 700 && document.activeElement !== q.r) { q.r.value = v; q.o.textContent = pctT(v); } }
  }
  function abreAjustes() {
    montaHoja("aj", "Ajustes del ambiente"); ajEl = {};
    cuerpo.append(el("p", { textContent: "Para dejar la luz a tu gusto en la pantalla grande. En el centro (100 %), como viene." }));
    for (const [k, nombre] of AJUSTES) {
      const v0 = entre(num(S.aj[k], 1), 0, 2), r = el("input", { type: "range", min: 0, max: 2, step: 0.05, value: v0 }), o = el("output", { textContent: pct(v0) }), q = ajEl[k] = { r, o, toca: 0 }; let tE = 0, ult = 0;
      const manda = () => { clearTimeout(tE); tE = 0; ult = performance.now(); canal.manda({ t: "aj", k, v: +(+r.value).toFixed(2) }); };
      r.addEventListener("input", () => { q.toca = performance.now(); o.textContent = pct(+r.value); if (!tE) tE = setTimeout(manda, Math.max(0, 90 - (performance.now() - ult))); });
      r.addEventListener("change", () => { q.toca = performance.now(); manda(); });
      cuerpo.append(el("div", { className: "talla ancha" }, el("span", { textContent: nombre }), r, o));
    }
    cuerpo.append(el("div", { className: "fila", style: "margin-top:8px" }, pulsa("Como venía", () => { canal.manda({ t: "ajCero" }); for (const k in ajEl) { ajEl[k].r.value = 1; ajEl[k].o.textContent = pct(1); ajEl[k].toca = 0; } }), pulsa("Listo", cierraHoja)));
  }
  function refrescaAjustes() {                                       // lo que cuenta el visor, salvo en el deslizador que se está moviendo
    const a = performance.now(); for (const k in ajEl) { const q = ajEl[k], v = entre(num(S.aj[k], 1), 0, 2); if (a - q.toca > 700 && document.activeElement !== q.r) { q.r.value = v; q.o.textContent = pct(v); } }
  }
  // Cambiar el nombre que se enseña de cada vehículo (en la pantalla grande, en el plano y en los menús). Vacío: el de siempre.
  function abreNombres() {
    montaHoja("nombres", "Cambiar nombres");
    cuerpo.append(el("p", { textContent: "Escribe el nombre que quieras para cada vehículo (24 letras como mucho). Si lo dejas vacío, vuelve el de siempre." }));
    if (!S.actores.length) cuerpo.append(el("p", { textContent: "No hay vehículos en la escena." }));
    for (const a of S.actores) {
      const c = el("input", { type: "text", maxLength: 24, value: a.nombre || "", placeholder: a.nombre0 || a.nombre || "", autocomplete: "off", spellcheck: false, enterKeyHint: "done" }); c.setAttribute("aria-label", "Nombre de " + (a.nombre0 || a.nombre || a.id)); c.setAttribute("autocapitalize", "sentences");
      c.addEventListener("change", () => canal.manda({ t: "nombre", id: a.id, txt: c.value.trim().slice(0, 24) })); c.addEventListener("keydown", (e) => { if (e.key === "Enter") c.blur(); });
      cuerpo.append(el("div", { className: "nomFila" }, el("i", { style: "background:" + (a.color || "#9fb6d0") }), c, el("small", { textContent: a.tipo || "" })));
    }
    cuerpo.append(el("div", { className: "fila", style: "margin-top:8px" }, pulsa("Los de siempre", () => { for (const a of S.actores) canal.manda({ t: "nombre", id: a.id, txt: "" }); setTimeout(() => { if (hojaViva === "nombres") abreNombres(); }, 450); }), pulsa("Listo", cierraHoja)));
  }
  function abreNorma() {
    const y = montaHoja("norma", nomEsc(escena()) || S.titulo || "La norma"), e = escena(), v = e && e.variantes[S.iVar];
    if (S.titulo && e && S.titulo !== e.corto) cuerpo.append(el("p", { textContent: S.titulo }));
    if (v) cuerpo.append(el("p", {}, v.ok ? "Versión bien hecha: " : "Versión mal hecha: ", el("b", { textContent: v.n })));
    if (S.res) cuerpo.append(el("p", {}, "Resultado: ", el("b", { textContent: S.res })));
    cuerpo.append(el("h3", { textContent: "Qué dice la norma" }), el("p", { textContent: S.norma || "Sin texto." })); if (S.fuente) cuerpo.append(el("p", {}, "Fuente: ", el("b", { textContent: S.fuente })));
    cuerpo.append(el("p", { textContent: AVISO })); cuerpo.scrollTop = y;
  }
  // Datos del enlace (al tocar la pastilla de arriba).
  async function abreEnlace() {
    montaHoja("enlace", "Enlace con la pantalla");
    const linea = (a, b) => el("p", {}, a + ": ", el("b", { textContent: b })), pRuta = linea("Camino", "…");
    cuerpo.append(linea("Estado", enlazado ? "enlazado" : textoEstado), linea("Código", salaBonita(sala)), linea("Ida y vuelta", ida ? ida.toFixed(ida < 10 ? 1 : 0).replace(".", ",") + " ms" : "sin medir"), pRuta);
    if (versionVisor !== VERSION_MANDO) cuerpo.append(el("p", { textContent: "El visor y el mando son de versiones distintas (" + versionVisor + " y " + VERSION_MANDO + "). Si algo no responde, recarga las dos páginas (Menú › Pantalla › Recargar)." }));
    cuerpo.append(el("div", { className: "fila" }, pulsa("Volver a conectar", () => { canal.retoma(); cierraHoja(); }), pulsa("Poner otro código", otroCodigo)));
    if (!comoApp()) cuerpo.append(el("div", { className: "fila", style: "margin-top:8px" }, pulsa("Pantalla completa y aplicación", abreApp)));
    const r = enlazado ? await canal.ruta() : ""; pRuta.lastChild.textContent = r || (enlazado ? "sin dato" : "sin enlace");
  }
  elEstado.addEventListener("click", abreEnlace);

  // ---------- Avisos cortos ----------
  let tT = 0; function tostada(texto, clase, ms) { const t = $("tostada"); t.textContent = texto; t.className = clase || ""; t.hidden = false; clearTimeout(tT); tT = setTimeout(() => { t.hidden = true; }, ms || 5000); }
  $("tostada").addEventListener("click", () => { $("tostada").hidden = true; });

  // ---------- Plano pequeño o grande: al tocarlo se agranda y entonces lo que se toca es el plano; al encogerlo vuelven los mandos de las dos mitades ----------
  const grande = () => document.body.classList.contains("planoGrande");
  function planoGrande(si) { document.body.classList.toggle("planoGrande", si); $("bPlano").textContent = si ? "⤡ Encoger" : "⤢"; aMano = false; ajusta = true; botones(); const t0 = performance.now(); (function sigue() { pinta(); if (performance.now() - t0 < 340) setTimeout(sigue, 30); })(); }
  $("planoTapa").addEventListener("click", () => planoGrande(true)); $("bPlano").addEventListener("click", () => planoGrande(!grande()));

  // ---------- La bola se lleva de sitio cogiéndola del asa; se acuerda de dónde se dejó ----------
  const bc = $("bolaCaja"), asa = $("bolaAsa"); let asaA = null, bolaEn = null;
  const ponBola = () => { if (!bolaEn) return; const w = bc.offsetWidth || 92; bc.style.left = entre(bolaEn[0] * innerWidth, 8, innerWidth - w - 8) + "px"; bc.style.top = entre(bolaEn[1] * innerHeight, document.querySelector("header").offsetHeight + 2, innerHeight - w - 8) + "px"; bc.style.right = "auto"; };
  try { const q = JSON.parse(localStorage.getItem("mandovial.bola") || "null"); if (Array.isArray(q) && q.length === 2) { bolaEn = q; ponBola(); } } catch (err) { /* sin sitio guardado */ }
  asa.addEventListener("pointerdown", (e) => { e.preventDefault(); try { asa.setPointerCapture(e.pointerId); } catch (err) { /* puntero de prueba */ } const r = bc.getBoundingClientRect(); asaA = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top }; });
  asa.addEventListener("pointermove", (e) => { if (!asaA || e.pointerId !== asaA.id) return; bolaEn = [(e.clientX - asaA.dx) / innerWidth, (e.clientY - asaA.dy) / innerHeight]; ponBola(); pinta(); });
  const asaFin = (e) => { if (!asaA || e.pointerId !== asaA.id) return; asaA = null; if (bolaEn) { try { localStorage.setItem("mandovial.bola", JSON.stringify(bolaEn)); } catch (err) { /* no se guarda */ } } };
  asa.addEventListener("pointerup", asaFin); asa.addEventListener("pointercancel", asaFin); window.addEventListener("resize", ponBola);
  // La bola no tapa los botones ni los letreros del plano (sobre lo demás se respeta dónde se deje): si donde está pisa alguno, se corre al hueco libre más cercano. El sitio que se eligió se
  // recuerda igual: en cuanto deja de estorbar (al encoger el plano, por ejemplo), vuelve a él.
  let tAparta = 0; const pideAparta = () => { clearTimeout(tAparta); tAparta = setTimeout(aparta, 230); };      // cuando el plano ha acabado de crecer o encoger
  function aparta() {
    if (asaA) return; if (bolaEn) ponBola(); else bc.style.left = bc.style.top = bc.style.right = "";
    const r = bc.getBoundingClientRect(), w = r.width, h = r.height, cab = document.querySelector("header").offsetHeight, est = [];
    for (const q of document.querySelectorAll(grande() ? "#planoBot button, #elegida, #pista, #barras button, .esq" : "#plano, #barras button, .esq")) { const b = q.getBoundingClientRect(); if (b.width && b.height && getComputedStyle(q).visibility !== "hidden") est.push([b.left - w - 5, b.top - h - 5, b.right + 13, b.bottom + 13]); }      // 13: el asa sobresale por arriba y por la izquierda
    const libre = (x, y) => !est.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]); if (libre(r.left, r.top)) return;
    let m = null, dm = 1e9; for (let y = cab + 12; y <= innerHeight - h - 8; y += 6) for (let x = 14; x <= innerWidth - w - 8; x += 6) { const d = Math.hypot(x - r.left, y - r.top); if (d < dm && libre(x, y)) { dm = d; m = [x, y]; } }
    if (m) { bc.style.left = m[0] + "px"; bc.style.top = m[1] + "px"; bc.style.right = "auto"; }
  }
  asa.addEventListener("pointerup", pideAparta); asa.addEventListener("pointercancel", pideAparta); window.addEventListener("resize", pideAparta);

  // ---------- Las dos mitades: un dedo a la izquierda desplaza la vista (como el clic derecho), a la derecha la gira (como el izquierdo). ----------
  // Los dos a la vez valen: uno en cada lado se desplaza mientras se mira. Dos dedos en el mismo lado acercan y alejan.
  // Desde dentro del vehículo las dos mitades giran la cabeza (no hay vista que desplazar).
  const tq = $("toque"), mIzq = tq.querySelector(".izq"), mDer = tq.querySelector(".der"), dT = new Map(); let pan = null, pzT = null;
  const mandaPan = grifo((fin) => { if (pan) canal.manda({ t: "pan", g: pan.g, sx: +pan.sx.toFixed(4), sy: +pan.sy.toFixed(4) }, !fin); });
  const ladoDe = (x) => { const r = tq.getBoundingClientRect(); return x < r.left + r.width / 2 ? "izq" : "der"; };
  const delLado = (l) => [...dT.values()].filter((o) => o.lado === l);
  const luces = () => { mIzq.classList.toggle("viva", delLado("izq").length > 0); mDer.classList.toggle("viva", delLado("der").length > 0); };
  const rotIzq = mIzq.querySelector("span"), subIzq = mIzq.querySelector("small"), rotDer = mDer.querySelector("span"), subDer = mDer.querySelector("small");
  function pintaMitades() {
    const d = dentro(); document.body.classList.toggle("conduce", d);
    rotIzq.textContent = d ? "Girar la cabeza" : "Desplazar"; subIzq.textContent = d ? "desde dentro del vehículo" : "como el clic derecho";
    rotDer.textContent = d ? "Girar la cabeza" : "Girar la vista"; subDer.textContent = d ? "desde dentro del vehículo" : S.modo === "planta" ? "al inclinarla pasa a vista libre" : "como el clic izquierdo";
  }
  tq.addEventListener("pointerdown", (e) => {
    e.preventDefault(); if (!enlazado) return; try { tq.setPointerCapture(e.pointerId); } catch (err) { /* puntero de prueba */ }
    const d = { x: e.clientX, y: e.clientY, lado: ladoDe(e.clientX) }; dT.set(e.pointerId, d); const m = delLado(d.lado);
    if (m.length === 2) { pzT = { lado: d.lado, d: Math.hypot(m[0].x - m[1].x, m[0].y - m[1].y) || 1 }; if (d.lado === "izq" && pan) { mandaPan.ya(); pan = null; } }
    else if (m.length === 1 && d.lado === "izq" && !dentro()) pan = { g: Date.now(), sx: 0, sy: 0 };
    luces();
  });
  tq.addEventListener("pointermove", (e) => {
    const d = dT.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y, H = tq.getBoundingClientRect().height || 300; d.x = e.clientX; d.y = e.clientY;
    if (pzT && d.lado === pzT.lado) { const m = delLado(d.lado); if (m.length >= 2) { const di = Math.hypot(m[0].x - m[1].x, m[0].y - m[1].y) || 1; zoomPor(pzT.d / di); pzT.d = di; } return; }
    if (d.lado === "izq" && !dentro()) { if (pan) { pan.sx += dx / H; pan.sy += dy / H; mandaPan(); } }
    else gira(dx / H, dy / H);
  });
  const sueltaT = (e) => {
    const d = dT.get(e.pointerId); if (!d) return; dT.delete(e.pointerId);
    if (pzT && d.lado === pzT.lado) { pzT = null; sueltaVista(); if (d.lado === "izq" && delLado("izq").length && !dentro()) pan = { g: Date.now(), sx: 0, sy: 0 }; }      // el dedo que queda sigue con lo suyo
    else if (d.lado === "izq" && !dentro()) { if (pan) { mandaPan.ya(); pan = null; } } else sueltaVista();
    luces();
  };
  tq.addEventListener("pointerup", sueltaT); tq.addEventListener("pointercancel", sueltaT);
  tq.addEventListener("wheel", (e) => { e.preventDefault(); if (!enlazado) return; zoomPor(Math.exp(e.deltaY * 0.0012)); }, { passive: false });      // con ratón, para probar

  // ---------- La franja del centro: deslizar el dedo arriba acerca y abajo aleja, como la rueda del ratón ----------
  const rueda = $("rueda"), surcos = rueda.querySelector(".surcos"); let rz = null, rzGiro = 0;
  // Tres zonas de zoom: la del centro (más ancha que su dibujo, para no fallar) y una pegada a cada lado. Lo que manda es dónde se puso el dedo: una vez cogida, puede irse a cualquier parte de la pantalla.
  for (const z of [$("zzC"), $("zzI")]) {
    const luz = z.id === "zzC" ? rueda : z;
    z.addEventListener("pointerdown", (e) => {
      e.preventDefault(); if (!enlazado || S.demo || rz) return; try { z.setPointerCapture(e.pointerId); } catch (err) { /* puntero de prueba */ }
      rz = { id: e.pointerId, y: e.clientY, luz }; luz.classList.add("viva");
    });
    z.addEventListener("pointermove", (e) => {
      if (!rz || e.pointerId !== rz.id) return; const dy = e.clientY - rz.y; if (!dy) return; rz.y = e.clientY;
      rzGiro += dy; surcos.style.backgroundPositionY = (rzGiro % 9) + "px";      // los surcos corren con el dedo, como una rueda que gira
      zoomPor(Math.exp(dy * 0.011));                                   // unos 100 px de recorrido: el triple de cerca (o de lejos)
    });
    const sueltaR = (e) => { if (!rz || e.pointerId !== rz.id) return; rz.luz.classList.remove("viva"); rz = null; sueltaVista(); };
    z.addEventListener("pointerup", sueltaR); z.addEventListener("pointercancel", sueltaR); z.addEventListener("contextmenu", (e) => e.preventDefault());
    z.addEventListener("wheel", (e) => { e.preventDefault(); if (!enlazado || S.demo) return; rzGiro -= Math.sign(e.deltaY) * 3; surcos.style.backgroundPositionY = (rzGiro % 9) + "px"; zoomPor(Math.exp(e.deltaY * 0.0012)); }, { passive: false });      // con ratón
  }

  // ---------- Menús de las esquinas: se mantiene el botón, sale una bandeja de casillas ordenadas y se desliza el dedo hasta la que se quiere ----------
  // (las que llevan más cosas, "▸", se abren al pararse encima). También vale tocar: un toque corto deja la bandeja abierta y se elige tocando.
  const ICO = { pared: '<rect x="3" y="6" width="18" height="12"/><path d="M3 10h18M3 14h18M9 6v4M15 6v4M6 10v4M12 10v4M18 10v4M9 14v4M15 14v4"/>', columna: '<path d="M7 4h10M7 20h10M9.5 4v16M14.5 4v16"/>', bordillo: '<path d="M3 16h8v-4h10"/><path d="M3 20h18"/>', rampa: '<path d="M3 19h18V8z"/><path d="M9 14.5l4-2.1"/>', plaza: '<path d="M7 19V5h10v14"/><path d="M10.5 15.5v-6h2a1.8 1.8 0 0 1 0 3.6h-2"/>', plazas: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M10 17V8h3.2a2.6 2.6 0 0 1 0 5.2H10"/>', bulto: '<rect x="5" y="7" width="14" height="12" rx="1.5"/><path d="M5 11h14M10.5 14h3"/>', techo: '<path d="M2.5 8h19M5 8v11M19 8v11"/>', techos: '<path d="M2.5 12.5L12 5l9.5 7.5"/><path d="M5.5 10.5V19h13v-8.5"/>', personas: '<circle cx="9" cy="4.6" r="2.2"/><path d="M9 7v7.2M5 10h8M9 14.2l-3.2 6M9 14.2l3.2 6"/><circle cx="18" cy="10.4" r="1.6"/><path d="M18 12.2v4.4M15.4 14h5.2M18 16.6l-2 3.6M18 16.6l2 3.6"/>', vehiculos: '<path d="M4.7 15.6H3v-3.3l2.6-.8 2.2-3.6h7l3.2 3.6 3 1v3.1h-2"/><path d="M8.7 15.6h6.3"/><circle cx="6.7" cy="15.8" r="2"/><circle cx="17" cy="15.8" r="2"/>', perros: '<circle cx="7" cy="9" r="1.8"/><circle cx="12" cy="6.3" r="1.8"/><circle cx="17" cy="9" r="1.8"/><path d="M12 11.5c-3 0-5.2 2.6-5.2 5 0 1.6 1.2 2.6 2.7 2.6 1 0 1.6-.5 2.5-.5s1.5.5 2.5.5c1.5 0 2.7-1 2.7-2.6 0-2.4-2.2-5-5.2-5z"/>', maletas: '<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M9 8V5.5h6V8M9 12v3M15 12v3"/>', bebe: '<path d="M5 11a7 7 0 0 1 7-7v7z"/><path d="M5 11h13.5a6.6 6.6 0 0 1-6.7 5A6.6 6.6 0 0 1 5 11zM18.5 11L21 6.5"/><circle cx="8.5" cy="19" r="1.5"/><circle cx="15.5" cy="19" r="1.5"/>', calle: '<path d="M9 21V7.5A4.5 4.5 0 0 1 13.5 3H15M6.5 21h5"/><path d="M15 3h4.5l-.9 3.2h-2.7z"/>', varios: '<path d="M12 3l8 4.2v9.6L12 21l-8-4.2V7.2z"/><path d="M4 7.2l8 4.3 8-4.3M12 11.5V21"/>', medida: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21zM7 12.5l2 2M10 9.5l2 2M13 6.5l2 2"/>', mas: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>', lista: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', atras: '<path d="M15 5l-7 7 7 7"/>', vista: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>', plano: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 12h8v7M11 5v3"/>', medidas: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21zM7 12.5l2 2M10 9.5l2 2M13 6.5l2 2"/>', malla: '<path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>', maniobras: '<path d="M4 6h10M4 12h7M4 18h10"/><path d="M16 9l5 3-5 3z"/>', calcular: '<circle cx="5" cy="18.5" r="2"/><path d="M7 18.5h6.5a4 4 0 0 0 0-8H11a3 3 0 0 1 0-6h7"/><path d="M15.5 2l3 2.5-3 2.5"/>', sitio: '<path d="M3.5 11.5L12 4l8.5 7.5"/><path d="M6 10v9.5h4.2v-5.2h3.6v5.2H18V10"/>', borrar: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>', elegido: '<path d="M5 3l14 8-6 2-2 6z"/>', girar: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.8v4.6h-4.6"/>', duplicar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', deshacer: '<path d="M8 6L3 11l5 5"/><path d="M3 11h11a5 5 0 0 1 0 10h-3"/>', rehacer: '<path d="M16 6l5 5-5 5"/><path d="M21 11H10a5 5 0 0 0 0 10h3"/>', demo: '<path d="M7 4l13 8-13 8z"/>', enlace: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    ojoNo: '<path d="M3 3l18 18"/><path d="M10.6 5.7A10.6 10.6 0 0 1 12 5.5c6.4 0 10 6.5 10 6.5a17 17 0 0 1-3 3.8M6.2 7.4A17 17 0 0 0 2 12s3.6 6.5 10 6.5a10 10 0 0 0 4-.8"/><path d="M9.9 9.9a2.8 2.8 0 0 0 4 4"/>', candado: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', candadoAbierto: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-1.9"/>',
    giraIzq: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 3.8v4.6h4.6"/>', pausa: '<path d="M8 5v14M16 5v14"/>', sigue: '<path d="M7 4l13 8-13 8z"/>', inicio: '<path d="M6 5v14"/><path d="M20 5l-10 7 10 7z"/>', retro: '<path d="M12 6l-8 6 8 6zM21 6l-8 6 8 6z"/>', avanza: '<path d="M12 6l8 6-8 6zM3 6l8 6-8 6z"/>', bucle: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>', quitar: '<path d="M6 6l12 12M18 6L6 18"/>', fondo: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 5"/>', fotos: '<rect x="3" y="7" width="18" height="12" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 7l1.5-2.5h5L16 7"/>', punto: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>', visor: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>', guardar: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>', conducir: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 14v6.5M10.2 11.2L4 9.2M13.8 11.2l6.2-2"/>' };
  Object.assign(ICO, { fotA: '<path d="M14.5 5l-7 7 7 7"/>', fotD: '<path d="M9.5 5l7 7-7 7"/>', rejilla: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    sinLuz: '<path d="M10 5a7 7 0 0 0 0 14c3 0 3-14 0-14z"/><path d="M15 12h5M3 3l18 18"/>', luzAuto: '<path d="M9 5a7 7 0 0 0 0 14c3 0 3-14 0-14z"/><path d="M14.5 17L18 7l3.500 10M15.800 13.500h4.400"/>', luzPos: '<path d="M10 7a5 5 0 0 0 0 10c2.200 0 2.200-10 0-10z"/><path d="M15 9.500l2-1M15.500 12H18M15 14.500l2 1"/>', luzCorta: '<path d="M10 5a7 7 0 0 0 0 14c3 0 3-14 0-14z"/><path d="M14 8l6 3M14 12l6 3M14 16l6 3"/>',
    luzNieD: '<path d="M9 5a7 7 0 0 0 0 14c3 0 3-14 0-14z"/><path d="M13 8l7 2M13 12l7 2M13 16l7 2M17 5.500c-1.500 2 1.500 4 0 6.500s1.500 4 0 6.500"/>', luzNieT: '<path d="M15 5a7 7 0 0 1 0 14c-3 0-3-14 0-14z"/><path d="M11 8H4M11 12H4M11 16H4M7.500 5.500c-1.500 2 1.500 4 0 6.500s1.500 4 0 6.500"/>',
    momento: '<path d="M4 5l9 7-9 7zM16 5v14M20 5v14"/>', escSig: '<path d="M4 5l7 7-7 7zM12 5l7 7-7 7zM21 5v14"/>', lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>', pizarra: '<path d="M3 5h18v11H3zM8 21l4-5 4 5M7 9h6M7 12h9"/>', ventana: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="12" y="11" width="7" height="6" rx="1"/>', nieve: '<path d="M12 3v18M4.2 7.500l15.600 9M19.800 7.500l-15.600 9"/>',
    senal: '<path d="M12 2.500l8.500 14.500h-17z"/><path d="M12 7.500v4.500M12 14.300v.1M12 17v5"/>',
    g_averias: '<path d="M4 9.5h3V7h5l2 2.5h3V13h2v-2.5h2v7h-2V15h-2v3H9l-2-2.5H4z"/>',
    g_traccion: '<rect x="3" y="4" width="4" height="6" rx="1"/><rect x="3" y="14" width="4" height="6" rx="1"/><rect x="17" y="4" width="4" height="6" rx="1"/><rect x="17" y="14" width="4" height="6" rx="1"/><path d="M7 7h10M7 17h10M12 7v10"/>',
    g_tresfrenadas: '<rect x="3" y="3.5" width="18" height="4.6" rx="1"/><rect x="3" y="9.7" width="18" height="4.6" rx="1"/><rect x="3" y="15.9" width="18" height="4.6" rx="1"/><path d="M6 5.8h9M6 12h5M6 18.2h11"/>',
    g_malestado: '<path d="M12 2.5l1.7 3.4 3.8-.9.1 3.9 3.5 1.7-2.3 3.1 1.6 3.5-3.8.8-.8 3.8-3.4-1.8-3.1 2.3-1.6-3.5-3.9-.1.9-3.8L2 12.5l3-2.4-1-3.7 3.9-.2z"/><path d="M12 8v5M12 16.2v.3"/>',
    g_n_luces: '<rect x="7.5" y="2.5" width="9" height="19" rx="2.5"/><circle cx="12" cy="7" r="1.6"/><path d="M12 10.4v3.4M9.8 17.2h4.4"/>',
    g_n_glorietas: '<circle cx="12" cy="12" r="8.8"/><path d="M12 3.2v6M12 14.8v6"/><path d="M9.4 9.2a4 4 0 0 0 0 5.6M14.6 9.2a4 4 0 0 1 0 5.6"/>',
    g_n_peatones: '<circle cx="8.5" cy="4.8" r="1.9"/><path d="M8.5 7.6v6l-2.6 6M8.5 13.6l2.8 6M5.4 11.2l3.1-2.6 3 2.4"/><path d="M15.5 9.5h5.5M15.5 13.5h5.5M15.5 17.5h5.5"/>',
    g_n_dosruedas: '<circle cx="5.4" cy="16.4" r="3.6"/><circle cx="18.6" cy="16.4" r="3.6"/><path d="M5.4 16.4 9 9.6h6l3.6 6.8M9 9.6l3.4 6.8h-7M14.2 6.6h2.4"/>',
    g_n_enlaces: '<path d="M5 21.5v-19M11.5 21.5v-19"/><path d="M20.5 21.5c0-6-4-6.500-4-12v-7"/><path d="M8.200 5v3M8.200 11v3M8.200 17v3"/>',
    g_n_curvas: '<path d="M6 21.5c0-6 11-6 11-11 0-3.800-5-4-5-8"/><path d="M11.500 21.500c0-4 10-5.500 10-11.500 0-4-4-4.500-4-7.500"/>',
    g_n_maniobras: '<path d="M4 20V4h5a4.200 4.200 0 0 1 0 8.400H4"/><path d="M14.500 20h6.500M17.800 17l3.200 3-3.200 3" transform="translate(0 -3)"/>',
    g_vistas: '<path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    g_x_coche: '<path d="M3 16v-3.500l2.200-5h9l3.800 5H21V16"/><circle cx="7" cy="16.500" r="2"/><circle cx="16.500" cy="16.500" r="2"/><path d="M11 7.500 13.500 3"/>',
    g_x_bordes: '<path d="M2 8.500h20M2 13h20M5 8.500V20M12 8.500V20M19 8.500V20"/><path d="M2 10.700h20"/>',
    g_x_tierra: '<path d="M7 21.500 10 3M17 21.500 14 3"/><path d="M12 6v.5M11.500 11v.5M12.500 15.500v.5M11.500 19.500v.5M3 9l1.500-3L6 9M18.500 13l1.500-3 1.500 3"/>',
    g_x_peajes: '<path d="M4 21V9h6v12M3 9h8M7 9V5"/><path d="M10 13h11M14 11.500l-1.500 3M18 11.500l-1.500 3"/>',
    g_x_vias: '<path d="M7 21.500V9a4.500 4.500 0 0 1 9 0v6"/><path d="M12.800 12l3.200 3.500 3.200-3.500"/>',
    g_m_trenes: '<rect x="6" y="3" width="12" height="13" rx="3"/><path d="M6 10h12M9 20l-2 2M15 20l2 2M8 16l-2 4h12l-2-4M9 13h.1M15 13h.1"/>',
    g_m_patinetes: '<circle cx="5" cy="18.500" r="2"/><circle cx="18" cy="18.500" r="2"/><path d="M7 18.500h9L13.500 4H10"/>',
    g_m_moto_perm: '<circle cx="5.500" cy="17" r="3"/><circle cx="18.500" cy="17" r="3"/><path d="M8.500 17h7l-3-7H8M12.500 10l1-4H17"/>',
    g_m_tuneles: '<path d="M3 20V12a9 9 0 0 1 18 0v8M7 20v-7a5 5 0 0 1 10 0v7M12 20v-2M12 15v-1.500"/>',
    g_m_bajadas: '<path d="M3 6l18 12M3 6v12h18"/><path d="M15 6c-1-1 1-1.500 0-3M19 8c-1-1 1-1.500 0-3"/>',
    g_m_carga: '<path d="M3 17h18M5 17v-4h10v4"/><circle cx="7" cy="19" r="1.700"/><circle cx="17" cy="19" r="1.700"/><path d="M13 4l6 2-1.500 5-6-2z"/>',
    g_m_camion: '<path d="M2 6h12v10H2zM14 10h4l4 3v3h-8z"/><circle cx="6.500" cy="18" r="2"/><circle cx="17.500" cy="18" r="2"/>',
    g_m_bus: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M3 11h18M9 5v6M15 5v6"/><circle cx="7.500" cy="19" r="1.700"/><circle cx="16.500" cy="19" r="1.700"/>',
    g_x_motos: '<circle cx="5.400" cy="16.400" r="3.400"/><circle cx="18.600" cy="16.400" r="3.400"/><path d="M5.400 16.400 9 10h5l4.600 6.400M14 10l-1-3h3M3 6l2 1M2 10l2.500.3"/>',
    g_x_orden: '<path d="M12 2.500 19.500 5v6c0 5-3.200 8.500-7.500 10.500C7.700 19.500 4.500 16 4.500 11V5z"/><path d="M12 7.500v5M12 15.500v.5"/>',
    g_x_control: '<path d="M3 20h18M12 20v-7"/><rect x="6" y="3" width="12" height="10" rx="1.500"/><circle cx="12" cy="8" r="2.500"/><path d="M5 20l1.500-4M19 20l-1.500-4"/>',
    g_x_clima: '<path d="M7 13a4 4 0 0 1 .5-8 5 5 0 0 1 9.300 1.500A3.300 3.300 0 0 1 17 13z"/><path d="M12.500 10.500 10.500 15h3l-2 4"/><path d="M2 21c1.700-1.300 3.300-1.300 5 0s3.300 1.300 5 0 3.300-1.300 5 0 3.300 1.300 5 0"/>',
    g_x_testigos: '<circle cx="12" cy="12" r="6"/><path d="M12 8.800v4M12 15v.2M3.500 7a10 10 0 0 0 0 10M20.500 7a10 10 0 0 1 0 10"/>',
    g_x_masivo: '<path d="M9 2v7H2M15 2v7h7M9 22v-7H2M15 22v-7h7"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M12 11v2M11 12h2"/>',
    g_x_cadena: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="9" r="3"/><circle cx="9" cy="18" r="3"/><path d="M8.900 6.700 15 8.300M16.300 11.500 10.800 15.700"/>',
    g_vista: '<path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    g_n_apuros: '<path d="M3 21V12a9 9 0 0 1 18 0v9"/><path d="M8.500 21v-7.500a3.500 3.500 0 0 1 7 0V21M12 15.500v1.500M12 19v2"/>',
    g_permisos: '<rect x="2.5" y="5" width="19" height="14" rx="2.2"/><circle cx="8" cy="10.6" r="2.1"/><path d="M4.8 16c.6-1.9 1.8-2.8 3.2-2.8s2.6 .9 3.2 2.8M14.2 9.5h4.3M14.2 12.5h4.3M14.2 15.5h2.5"/>',
    g_despues: '<path d="M4 16l1.5-5h9l1.5 5M3 16h14v3H3zM6 19v2M14 19v2M20 5v6M17 8h6"/>',
    g_cristal: '<path d="M2.500 18L6.500 6h11l4 12z"/><path d="M12 8.500c1.600 2 2.400 3.100 2.400 4.300a2.400 2.400 0 0 1-4.800 0c0-1.200.800-2.300 2.400-4.300z"/>', g_solbajo: '<path d="M7.500 17a4.500 4.500 0 0 1 9 0M2 17h20M7 21h10M12 6.500v3M4.600 10l2 1.900M19.400 10l-2 1.900"/><path d="M9 3h6"/>', g_ahora: '<path d="M3 15.500v-3l2.500-.8L8 7.500h8l2.500 4.200 2.500.8v3z"/><circle cx="7.500" cy="16" r="1.700"/><circle cx="16.500" cy="16" r="1.700"/><path d="M8.500 4.500a5 5 0 0 1 7 0M9 20.500h6"/>', g_conductor: '<circle cx="12" cy="7" r="3.500"/><path d="M4.500 21a7.500 7.500 0 0 1 15 0"/><path d="M9 21a3 3 0 0 1 6 0"/>', amanecer: '<path d="M6 17a6 6 0 0 1 12 0M2 17h20M5 21h14M12 7V2M9.500 4.500L12 2l2.500 2.500"/>',
    g_largos: '<path d="M1.5 9.5h13V14h-13zM16 9h3.2l3.3 3v3H16zM14.5 13H16"/><path d="M4 9.5 6 6h4.5l2 3.5"/><circle cx="4.5" cy="16.5" r="1.7"/><circle cx="9" cy="16.5" r="1.7"/><circle cx="19" cy="17" r="1.8"/>',
    g_noche: '<path d="M15.5 3.5a7 7 0 1 0 5 9.5 5.5 5.5 0 0 1-5-9.5z"/><path d="M3 19h9M3 21.5h6"/>',
    g_pilar: '<path d="M3 19L9 5h12M9 5l-2.500 14M3 19h18"/><circle cx="15" cy="10" r="1.600"/><path d="M15 12v5"/>', g_sorpresas: '<circle cx="7" cy="16" r="4"/><path d="M4 14l6 4M17 4v9M17 17v1.500M11 8l2 2"/>',
    g_imprevistos: '<path d="M3 17h2.5M9 17h6M18.5 17H21v-4l-4-1.500-3-4H7l-2 4.500-2 .8z"/><circle cx="7.200" cy="17.500" r="1.800"/><circle cx="16.800" cy="17.500" r="1.800"/><path d="M10 4.500L8.500 2M14 4.500L15.500 2M12 4V1.500"/>', g_dosruedas: '<circle cx="5.500" cy="16" r="3.500"/><circle cx="18.500" cy="16" r="3.500"/><path d="M5.500 16l4-7h6l3 7M9.500 9L12 16h-6.500M15.500 9l-1-3h3"/>', g_carretera: '<path d="M8.500 3L3 21M15.500 3L21 21M12 4v2.500M12 9.500v3M12 16v4"/>', g_ciudad: '<path d="M3 21h18M5 21V8l6-3v16M11 10h8v11M7.500 11h1M7.500 14.500h1M7.500 18h1M14 13.500h2M14 17h2"/>', g_nieve: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9.500 3.800L12 6l2.500-2.200M9.500 20.200L12 18l2.500 2.200M3.600 10.500l3.200-1-.8-3.200M20.400 13.500l-3.200 1 .8 3.200M20.400 10.500l-3.200-1 .8-3.200M3.600 13.500l3.200 1-.8 3.200"/>', g_especiales: '<path d="M4 2v20M20 2v20M12 5l3.500 7L12 19l-3.500-7z"/>', g_derrapes: '<path d="M3 5l12 5-1.600 4L1.400 9zM15.500 11l4.500-3.500 2.400 3.200-4.500 3.500z"/><path d="M9 16c-1.500 1.900-2.200 2.900-2.200 3.900a2.200 2.200 0 0 0 4.400 0c0-1-.7-2-2.200-3.900z"/>', g_manda: '<path d="M12 21v-7M8 21h8"/><circle cx="12" cy="4.500" r="2.300"/><path d="M12 7v7M4 9.500h16M20 9.500V6"/>', g_marcas: '<path d="M7 2L3 22M17 2l4 20"/><path d="M12 21v-9M9 14.500l3-4 3 4M12 3v3"/>', g_sinsenales: '<path d="M12 22v-8"/><circle cx="12" cy="8.500" r="5.500"/><path d="M4 2l16 20"/>',
    g_remolques: '<path d="M2 7h10v8H2zM12 13h3l2-3h4v5h-9"/><circle cx="6" cy="17.500" r="2"/><circle cx="18" cy="17.500" r="2"/>', g_temario: '<rect x="6" y="3" width="12" height="13.500" rx="3"/><path d="M6 10.500h12M12 3v7.500M9 13.500h.01M15 13.500h.01M9.500 16.500L7 21M14.500 16.500L17 21M8.200 19h7.600"/>', g_propios: '<path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/>',
    faro: '<path d="M10 5a7 7 0 0 0 0 14c3 0 3-14 0-14z"/><path d="M14 8h6M14 12h7M14 16h6"/>', sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    atardecer: '<path d="M5 17a7 7 0 0 1 14 0M2 17h20M5 21h14M12 3v4M4.5 9.5l2 2M19.5 9.5l-2 2"/>', luna: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>', niebla: '<path d="M4 8h16M2 12h14M8 16h14M5 20h12"/>',
    zonas: '<path d="M4 12l15-7v14z"/><circle cx="4" cy="12" r="1.6"/>', rutas: '<path d="M5 20c0-8 14-8 14-16"/><path d="M16 4h3v3"/>', nombres: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
    granizo: '<path d="M7 14a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.500 1.500A3.500 3.500 0 0 1 17 14"/><circle cx="8" cy="18" r="1.300"/><circle cx="12.500" cy="20" r="1.300"/><circle cx="16.500" cy="17.500" r="1.300"/>',
    lluvia: '<path d="M7 14a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.5 1.5A3.5 3.5 0 0 1 17 14M8 17l-1 3M12.5 17l-1 3M17 17l-1 3"/>', norma: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>', reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>', calidad: '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>',
    intIzq: '<path d="M11 5l-7 7 7 7v-4h9V9h-9z"/>', intDer: '<path d="M13 5l7 7-7 7v-4H4V9h9z"/>', emerg: '<path d="M12 3L2 20h20z"/><path d="M12 9.5L7.2 17h9.6z"/>', freno: '<circle cx="12" cy="12" r="6"/><path d="M4.5 6a9 9 0 0 0 0 12M19.5 6a9 9 0 0 1 0 12M12 9v3.5M12 15h.01"/>',
    atrasR: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9.5 16V8h3a2.3 2.3 0 0 1 0 4.6h-3M12.5 12.6l2.5 3.4"/>', arriba: '<rect x="8" y="3" width="8" height="18" rx="3"/><path d="M8 9h8M8 16h8"/>', seguir: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    // versión 6: vistas, retrovisores, fijar, ajustes, marcadores, medir, «¿y si…?», para quién, sectores de las zonas de visión y los grupos de escenas
    cuadroM: '<path d="M4 17a8.500 8.500 0 1 1 16 0"/><path d="M12 14l4-5M6.500 13h1M16.500 13h1M12 7.500v1"/><circle cx="12" cy="14" r="1.300"/>',
    espPan: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/><rect x="6" y="7" width="5.5" height="4" rx="1.2"/><rect x="13.5" y="7" width="4.500" height="4" rx="1.2"/>', espejo: '<path d="M6 8h10a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z"/><path d="M6 11H3M10 13l2.5-2.5M13 14l3-3"/>', fijar: '<path d="M12 21s-6-5.6-6-10.2a6 6 0 0 1 12 0C18 15.4 12 21 12 21z"/><circle cx="12" cy="10.8" r="2.2"/>',
    casas: '<path d="M3 21h18M6 13V4h7v9M16 13V8h3v5"/><path d="M8 7h3M8 10h3"/><path d="M9.500 15v3m-2-1.500 2 2 2-2"/>',
    vida: '<path d="M8 21v-6M16.500 21v-4M3 21h18"/><circle cx="8" cy="10" r="5"/><circle cx="16.500" cy="14" r="3"/><path d="M15 5q1.500-1.500 3 0q1.500-1.500 3 0"/>',
    ajustes: '<path d="M4 7h8M16 7h4M4 12h2M10 12h10M4 17h10M18 17h2"/><circle cx="14" cy="7" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="17" r="2"/>',
    marca: '<path d="M6 21V4"/><path d="M6 5h12l-2.6 3.5L18 12H6"/>', marcaAnt: '<path d="M12 21V5"/><path d="M12 6h8.5l-2 3 2 3H12"/><path d="M7 9.5L3.5 13 7 16.5"/>', marcaSig: '<path d="M4 21V5"/><path d="M4 6h8.5l-2 3 2 3H4"/><path d="M17 9.5l3.5 3.5-3.5 3.5"/>',
    ysi: '<circle cx="12" cy="12" r="9"/><path d="M9 9.5a3 3 0 1 1 4.6 2.5c-1 .7-1.6 1.3-1.6 2.5"/><path d="M12 17.5h.01"/>', lapiz: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/><path d="M14 6.5l3.5 3.5"/>',
    todos: '<circle cx="7" cy="8.5" r="3"/><circle cx="17" cy="8.5" r="3"/><circle cx="12" cy="16.5" r="3"/>',
    zDel: '<rect x="9.5" y="13" width="5" height="8" rx="1.5"/><path d="M12 13L5.5 3h13z"/>', zLat: '<rect x="9.5" y="8" width="5" height="8" rx="1.5"/><path d="M9.5 12L2.5 7.5v9zM14.5 12l7-4.5v9z"/>', zTras: '<rect x="9.5" y="3" width="5" height="8" rx="1.5"/><path d="M12 11L5.5 21h13z"/>',
    flArr: '<path d="M12 20V5M6 11l6-6 6 6"/>', flAba: '<path d="M12 4v15M6 13l6 6 6-6"/>', flDer: '<path d="M4 12h15M13 6l6 6-6 6"/>', flIzq: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
    glorieta: '<circle cx="12" cy="12" r="3"/><path d="M12 4a8 8 0 0 1 7.5 5.2M20 12a8 8 0 0 1-5.2 7.5M12 20a8 8 0 0 1-7.5-5.2M4 12a8 8 0 0 1 5.2-7.5"/><path d="M19.9 5.8l-.4 3.4-3.3-.9"/>',
    cruce: '<path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6"/>', cebra: '<path d="M3 5.5h18M3 18.5h18"/><path d="M6 9v6M10 9v6M14 9v6M18 9v6"/>',
    fav: '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z"/>', golpe: '<path d="M12 2.5l2 5 5-2-2 5 4.5 1.5L17 14l2 5-5-2-2 4.5L10 17l-5 2 2-5-4.5-2L7 10.5 5 5.5l5 2z"/>',
    // los grupos de escenas, por su identificador: los mismos dibujos que en el visor (ICONO_GRUPO de app.js)
    g_glorietas: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/>',
    g_cruces: '<path d="M9 2v7H2M15 2v7h7M9 22v-7H2M15 22v-7h7"/>',
    g_peatones: '<path d="M3 20l3-16M9 20l1.5-16M15 20L13.5 4M21 20L18 4"/>',
    g_semaforos: '<rect x="8" y="2" width="8" height="20" rx="3"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
    g_adelantamientos: '<path d="M6 21V9a4 4 0 0 1 8 0v3a4 4 0 0 0 4 4M16 13l2 3-3 1"/>',
    taller: '<path d="M14.500 6.500a4.500 4.500 0 0 1 5.800-4l-2.800 2.800.6 2.600 2.600.6 2.800-2.800a4.500 4.500 0 0 1-5.900 5.600L8 21a2.300 2.300 0 0 1-3.300-3.300l9.900-9.600z" transform="translate(-1.500 .5)"/>', rayosx: '<path d="M3 15l2-5 3-3h8l3 3 2 5v3H3z" stroke-dasharray="2.500 2"/><circle cx="7" cy="17" r="2.500"/><circle cx="17" cy="17" r="2.500"/>',
    g_senales: '<path d="M8.5 3h7L20 7.5v7L15.5 19h-7L4 14.5v-7z"/><path d="M12 19v3M8.5 11h7"/>',
    g_estrechos: '<path d="M5 2v6l4 4v10M19 2v6l-4 4v10"/>',
    g_bicis: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7M9 7h3"/>',
    g_urgencias: '<path d="M7 18v-5a5 5 0 0 1 10 0v5M5 18h14v3H5zM12 3v2M4.5 6L6 7.5M19.5 6L18 7.5"/>',
    g_animales: '<circle cx="7" cy="10" r="1.8"/><circle cx="11" cy="6.5" r="1.8"/><circle cx="16" cy="7.5" r="1.8"/><circle cx="18.5" cy="12" r="1.8"/><path d="M8.5 17.5c0-3 2-5 4.5-5s4 2 4 4.5-2 3-4.2 3-4.3-.5-4.3-2.5z"/>',
    g_carriles: '<path d="M4 2v20M20 2v20M12 3v3M12 9v3M12 15v3M12 21v1"/>',
    g_incorporaciones: '<path d="M8 22V2M18 22v-5c0-5-10-5-10-11M5 5l3-3 3 3"/>',
    g_adelantar: '<rect x="14" y="8.500" width="6" height="9.500" rx="2"/><path d="M14 12h6M12 21.500C4 17 4 8.500 11.500 3.500M7.800 3.200l4-.200.400 4"/>',
    g_lentos: '<path d="M12 3l9.5 17h-19zM12 10v5M12 17.5v.5"/>',
    g_autovia: '<path d="M7 21l3-12M17 21l-3-12M12 20v-2.500M12 14.500V12M2.500 9h19M5.500 9V5h13v4"/>',
    g_giros: '<path d="M7 22V9a5 5 0 0 1 10 0v6M14 12l3 3 3-3"/>',
    g_estacionar: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M9.5 17V7H13a3 3 0 0 1 0 6H9.5"/>',
    g_frenada: '<path d="M4 17a8 8 0 1 1 16 0M12 17l4-6M3 20h18"/>',
    g_fisica: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
    g_visibilidad: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
    // los vehículos de cada permiso (los mismos dibujos que ICONO_PERMISO de permisos.js)
    p_AM: '<circle cx="6" cy="16.4" r="2.6"/><circle cx="18.5" cy="16.4" r="2.6"/><path d="M8.600 16.200h5.900l2.500-8.700h-2.500M6 13.800c0-2 1.500-3 3.500-3h2.500M5.500 10.800h5"/>', p_A: '<circle cx="5" cy="15.8" r="3.2"/><circle cx="19" cy="15.8" r="3.2"/><path d="M5 15.800l4.500-5h6l3.500 5M9.500 10.800l2.500 5H8.200M15.500 10.800L14 6.500h3M6.500 9.300h4"/>', p_B: '<circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 17H2.500v-4l2-1 2.500-4.500h7.500L18 12l3.500 1v4H19M9 17h6M5 12h12.500M11 7.500V12"/>', p_BR: '<circle cx="4.5" cy="17.3" r="1.7"/><circle cx="11" cy="17.3" r="1.7"/><circle cx="19" cy="17.3" r="1.7"/><path d="M6.200 17.300h3.100M2.800 17.300H1.500v-3.300L3 13l1.500-3h5l2.500 3.200 1.500.8v3.300h-.8M13.500 16.500h2v-5h7v5.800h-1.800M17.300 17.300h-1.800v-.8"/>', p_C: '<circle cx="6" cy="17" r="2"/><circle cx="18" cy="17" r="2"/><path d="M4 17H1.500V5.500h13V17M8 17h8M14.500 8.500h4l3.500 4V17h-2M17 8.500v4h5"/>', p_CR: '<circle cx="3.5" cy="17.5" r="1.5"/><circle cx="7" cy="17.5" r="1.5"/><circle cx="15" cy="17.5" r="1.5"/><circle cx="21" cy="17.5" r="1.5"/><path d="M2 17.500H.8V6h13v9.500H5M8.500 17.500h5M13.800 9.500h.1M15.500 15.500v-7h4l3.300 3.800v5.200h-.3M16.500 17.500h3M19 8.500v3.800h3.800"/>', p_D: '<circle cx="6" cy="17" r="2"/><circle cx="17.5" cy="17" r="2"/><path d="M4 17H2V6a1.500 1.500 0 0 1 1.500-1.500h17A1.500 1.500 0 0 1 22 6v11h-2.500M8 17h7.500M2 11h20M7 4.500V11M12 4.500V11M17 4.500V11"/>',
    semaforo: '<rect x="8" y="2.5" width="8" height="19" rx="3"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>', escena: '<path d="M8 3L4 21M16 3l4 18M12 4v3M12 10.5v3M12 17v3"/>' });
  const icoDe = (k) => (ICO[k] ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICO[k] + "</svg>" : "");
  const ab = $("abanico"), PC = MARCO === "menu", topePC = () => { const q = parent.document.querySelector("#abajo").getBoundingClientRect(); return q.height ? q.top - 8 : innerHeight - 90; }, anchoPC = (n) => (n > 24 ? 8 : n > 12 ? 7 : n > 6 ? 6 : Math.max(n, 2)) * 110 + 10; let fan = null;
  function pintaFan() {
    ab.textContent = ""; for (const q of [$("bMas"), $("bMenu")]) q.classList.toggle("abierto", !!fan && fan.boton === q);
    if (!fan) { ab.hidden = true; return; } ab.hidden = false;
    const r = fan.boton.getBoundingClientRect(), W = innerWidth, n = Math.max(1, fan.items.length), sub = fan.pila.length > 0, izq = fan.izq;
    const mI = Math.max(8, $("bMenu").getBoundingClientRect().left), mD = Math.max(8, W - $("bMas").getBoundingClientRect().right);      // márgenes de los lados (cuentan la muesca del móvil)
    const mg = 8, hu = 6, p = 8, tH = 20, AT = 46, aW = sub ? AT + hu : 0;      // separación, hueco entre casillas, borde de la bandeja, alto del título y ancho de "Atrás"
    // Dos sitios posibles: al lado del botón, entre los dos botones de esquina (móvil tumbado), o encima de él, a todo lo ancho (móvil de pie).
    // Se prueba primero el que toca y con casillas anchas; si las filas no caben a lo alto, se estrechan las casillas (caben más por fila) o se cambia de sitio.
    const cabe = (x0, x1, pie, wMin) => {
      const gW = x1 - x0 - 2 * p - aW, cMax = Math.max(1, Math.floor((gW + hu) / (wMin + hu))), filas = Math.ceil(n / cMax), cols = Math.ceil(n / filas);
      return { x0, x1, pie, filas, cols, w: Math.min(PC ? 104 : 88, Math.floor((gW - (cols - 1) * hu) / cols)), h: Math.min(PC ? 72 : 60, Math.floor((pie - mg - 2 * p - tH - (filas - 1) * hu) / filas)) };
    };
    const sitios = [(wMin) => cabe(mI + r.width + mg, W - mD - r.width - mg, r.bottom, wMin), (wMin) => cabe(mI, W - mD, r.top - mg, wMin)]; if (W < innerHeight) sitios.reverse(); if (PC && W >= innerHeight) { const t = Math.min(W - mI - mD, anchoPC(n) + aW); sitios.splice(0, 2, (wMin) => cabe(izq ? mI : W - mD - t, izq ? mI + t : W - mD, Math.min(r.top - mg, topePC()), wMin)); }
    let geo = null; for (const wMin of [76, 66, 56]) { for (const s of sitios) { const q = s(wMin); if (q.w >= 48 && (!geo || q.h > geo.h)) geo = q; if (geo && geo.h >= 46) break; } if (geo && geo.h >= 46) break; }
    if (!geo) geo = sitios[0](56); geo.h = Math.max(30, geo.h); geo.w = Math.max(40, geo.w);
    const { filas, cols, w, h } = geo, ancho = 2 * p + aW + cols * w + (cols - 1) * hu, alto = 2 * p + tH + filas * h + (filas - 1) * hu, y = geo.pie - alto; let x = izq ? geo.x0 : geo.x1 - ancho;
    // Que no tape la bola de vista (que puede estar en cualquier sitio): si la pisa, la bandeja se corre a un lado, si hay sitio.
    const bo = bc.getBoundingClientRect(), pisa = (xx) => xx < bo.right + 6 && xx + ancho > bo.left - 6 && y < bo.bottom + 6 && y + alto > bo.top - 6;
    if (pisa(x)) { const ops = (izq ? [bo.right + 6, bo.left - 6 - ancho] : [bo.left - 6 - ancho, bo.right + 6]).filter((xx) => xx >= geo.x0 - 0.5 && xx + ancho <= geo.x1 + 0.5); if (ops.length) x = ops[0]; }
    const caja = el("div", { className: "caja" }), tit = el("div", { className: "tit" }); Object.assign(caja.style, { left: x + "px", top: y + "px", width: ancho + "px", height: alto + "px" });
    tit.append(izq ? "Menú" : "Escenas"); if (sub) tit.append(" › ", el("b", { textContent: fan.titulo || "" })); tit.style.textAlign = izq ? "left" : "right"; caja.append(tit); ab.append(caja);
    ab.classList.toggle("bajo", h < 54); fan.pos = []; fan.caja = { x, y, w: ancho, h: alto };
    const pon = (it, bx, by, bw, bh, clase) => {
      const b = el("div", { className: "b" + clase + (it.apagado ? " apagado" : "") + (it.puesto ? " puesto" : "") + (it.sub ? " sub" : "") }); b.innerHTML = it.img ? "" : icoDe(it.i); if (it.img) b.append(el("img", { src: it.img, alt: "" })); if (it.rot) { const m = el("em", { textContent: it.rot }); if (it.col) m.style.color = it.col; b.append(m); } b.append(el("span", { textContent: it.t })); if (it.cl) { b.classList.add(it.cl); b.style.animationDelay = -(performance.now() % 1800) + "ms"; }
      Object.assign(b.style, { left: bx + "px", top: by + "px", width: bw + "px", height: bh + "px" }); ab.append(b); fan.pos.push({ x: bx + bw / 2, y: by + bh / 2, w: bw, h: bh, it, b });
    };
    const gx = x + p + (izq ? aW : 0), gy = y + p + tH;
    if (sub) pon({ t: "Atrás", i: "atras", atras: true }, izq ? x + p : x + ancho - p - AT, gy, AT, alto - 2 * p - tH, " atras");      // "Atrás": una casilla alta en el lado del botón, a mano del dedo
    fan.items.forEach((it, k) => pon(it, gx + (k % cols) * (w + hu), gy + Math.floor(k / cols) * (h + hu), w, h, ""));
  }
  const cierraFan = () => { if (!fan) return; clearTimeout(fan.tSub); fan = null; pintaFan(); };
  const enFan = (e) => { let m = -1; if (fan) fan.pos.forEach((q, i) => { if (!q.it.apagado && Math.abs(e.clientX - q.x) <= q.w / 2 + 3 && Math.abs(e.clientY - q.y) <= q.h / 2 + 3) m = i; }); return m; };      // la casilla bajo el dedo (el hueco entre dos cuenta para la más cercana)
  const enCaja = (e) => !!fan && !!fan.caja && e.clientX >= fan.caja.x && e.clientX <= fan.caja.x + fan.caja.w && e.clientY >= fan.caja.y && e.clientY <= fan.caja.y + fan.caja.h;
  const marcaFan = (i) => { if (!fan || i === fan.sobre) return; if (fan.pos[fan.sobre]) fan.pos[fan.sobre].b.classList.remove("on"); if (fan.pos[i]) fan.pos[i].b.classList.add("on"); fan.sobre = i; };
  function entraFan(it, e) {
    if (it.atras) { fan.items = fan.pila.pop(); fan.ruta.pop(); fan.titulo = fan.ruta[fan.ruta.length - 1] || ""; } else { fan.pila.push(fan.items); fan.ruta.push(it.t); fan.items = typeof it.sub === "function" ? it.sub() : it.sub; fan.titulo = it.t; }
    fan.sobre = -1; fan.ancla = e ? { x: e.clientX, y: e.clientY } : null; pintaFan(); try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) { /* sin vibración */ }
  }
  let sinClic = 0; window.addEventListener("click", (e) => { if (performance.now() < sinClic) { e.stopPropagation(); e.preventDefault(); } }, true);
  function eligeFan(it) {
    if (it.sub || it.atras) { entraFan(it); return; }
    sinClic = performance.now() + 500;
    // El menú no se cierra solo (pedido por Jonathan el 26/12): se van tocando cosas (malla, medidas, fondo…) y se cierra tocando fuera o su botón.
    // Solo lo cierran las casillas que abren otra cosa encima (una lista, conducir, la demostración). La bandeja de "+" sí se cierra al añadir.
    if (it.queda || (fan.izq && !it.cierra)) { it.h(); it.puesto = !it.puesto; fan.sobre = -1; pintaFan(); return; }
    cierraFan(); it.h();
  }
  function rehaceFan() {                                             // con el menú abierto, lo que cuenta el visor (qué está puesto) se ve al momento
    if (!fan || fan.gesto || !fan.izq || !fan.lista) return; let items = fan.lista(); const pila = [], ruta = [];
    for (const t of fan.ruta) { const it = items.find((q) => q.t === t); if (!it || !it.sub) break; pila.push(items); ruta.push(t); items = typeof it.sub === "function" ? it.sub() : it.sub; }
    fan.items = items; fan.pila = pila; fan.ruta = ruta; fan.titulo = ruta[ruta.length - 1] || ""; fan.sobre = -1; pintaFan();
  }
  for (const [id, lista] of [["bMas", () => itemsMas()], ["bMenu", () => itemsMenu()]]) { const b = $(id);
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); if (!enlazado) return; if (fan && !fan.gesto && fan.boton === b) { cierraFan(); return; }      // con la bandeja abierta, tocar su botón la cierra
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* puntero de prueba */ }
      fan = { boton: b, izq: id === "bMenu", lista, ruta: [], items: lista(), pila: [], id: e.pointerId, x0: e.clientX, y0: e.clientY, gesto: true, sobre: -1, mov: 0, ult: e }; pintaFan(); }); }
  window.addEventListener("pointermove", (e) => {
    if (!fan || !fan.gesto || e.pointerId !== fan.id) return; fan.ult = e; fan.mov = Math.max(fan.mov, Math.hypot(e.clientX - fan.x0, e.clientY - fan.y0));
    if (fan.ancla) { if (Math.hypot(e.clientX - fan.ancla.x, e.clientY - fan.ancla.y) < 16) return; fan.ancla = null; }      // recién abierto un submenú, el dedo tiene que moverse para elegir (así no se cuela lo que cae debajo)
    const i = enFan(e); if (i === fan.sobre) return; marcaFan(i); clearTimeout(fan.tSub); const it = i >= 0 && fan.pos[i].it;
    if (it && (it.sub || it.atras)) fan.tSub = setTimeout(() => { if (fan && fan.gesto && fan.sobre === i) entraFan(it, fan.ult); }, 280);
  }, true);
  const finFan = (e) => {
    if (!fan || !fan.gesto || e.pointerId !== fan.id) return; clearTimeout(fan.tSub); fan.gesto = false; if (e.type === "pointercancel") { cierraFan(); return; }
    const i = fan.ancla ? -1 : enFan(e); if (i >= 0) eligeFan(fan.pos[i].it); else if (fan.mov > 34 && !fan.ancla) cierraFan();      // un toque corto lo deja abierto para elegir tocando
  };
  window.addEventListener("pointerup", finFan, true); window.addEventListener("pointercancel", finFan, true);
  ab.addEventListener("pointerdown", (e) => { if (!fan || fan.gesto) return; e.preventDefault(); const i = enFan(e); if (i >= 0) eligeFan(fan.pos[i].it); else if (!enCaja(e)) { sinClic = performance.now() + 500; cierraFan(); } });      // tocar fuera de la bandeja la cierra
  window.addEventListener("resize", () => { if (fan) { fan.sobre = -1; pintaFan(); } });
  // En el ordenador el marco se recorta a lo que hay a la vista: se le dice a la pantalla cada vez que cambia. Y las teclas que no son para escribir van a la pantalla.
  if (PC) {
    const caja = (n, m) => { const r = n.getBoundingClientRect(); return r.width ? [Math.floor(r.left - m), Math.floor(r.top - m), Math.ceil(r.width + 2 * m), Math.ceil(r.height + 2 * m)] : null; };
    const informa = () => { const pie = innerHeight - topePC(); if (pie !== informa.pie) document.body.style.setProperty("--pie", (informa.pie = pie) + "px"); const ap = $("aparatos"); if (ap && !ap.hidden) { parent.__marco([[0, 0, innerWidth, innerHeight]]); return; } const pl = parent.document.querySelector("#panel"); document.body.classList.toggle("conPanel", !!pl && !pl.classList.contains("cerrado")); document.body.classList.toggle("sinBola", !!S.ta || !enlazado); parent.__marco([$("bMenu"), $("bMas"), $("bolaCaja"), ab.hidden ? null : ab.querySelector(".caja"), $("hoja").hidden ? null : $("hojaDentro"), $("tostada").hidden ? null : $("tostada")].map((n, i) => n && caja(n, i < 3 ? 6 : 10)).filter(Boolean)); };
    setInterval(informa, 70); setTimeout(() => { window.__mando.cierraTodo = () => { if (fan) cierraFan(); if (!$("hoja").hidden) cierraHoja(); }; }, 0); window.addEventListener("pointerdown", () => requestAnimationFrame(informa), true);
    for (const n of ["keydown", "keyup"]) window.addEventListener(n, (e) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== "range") return; if (e.key === "Escape") { if (n === "keydown") { if (fan) cierraFan(); else if (!$("hoja").hidden) cierraHoja(); } return; } e.preventDefault(); parent.dispatchEvent(new parent.KeyboardEvent(n, { key: e.key, code: e.code, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, bubbles: true })); });
  }

  function abreMenuEn(t) { fan = { boton: $("bMenu"), izq: true, lista: itemsMenu, ruta: [t], items: itemsMenu(), pila: [], gesto: false, sobre: -1, mov: 0 }; sinClic = performance.now() + 700; rehaceFan(); }

  // El botón de la derecha: las escenas. Si hay más de un grupo (glorietas, cruces, peatones…), primero una casilla por grupo con su dibujo y, dentro,
  // sus escenas; con un solo grupo, las escenas directamente. Cada escena, con su número y su nombre corto. "Lista" las enseña todas con el título entero y sus versiones.
  function itemsMas() {
    const cas = (e) => ({ t: e.corto || e.titulo || e.id, rot: e.n ? String(e.n) : "", puesto: e.id === S.esc, h: () => canal.manda({ t: "escena", id: e.id }) }), verLista = { t: "Lista", i: "lista", h: () => abreEscenas() }, busca = { t: "Buscar", i: "lupa", h: () => abreEscenas("*todas", true) };
    const gs = porGrupos(), mia = escena(), casG = (q) => ({ t: nomG(q.g), i: icoGrupo(q.g), puesto: !especial(q.g.id) && !!mia && q.e.includes(mia), sub: () => [...q.e.slice(0, 32).map(cas), { ...verLista, h: () => abreEscenas(q.g.id) }] });
    const l = gs.length > 1 ? [...sueltos(gs).map(casG), ...porFam(gs).map((x) => ({ t: x.f.nombre, i: icoFam(x.f), puesto: !!mia && x.gs.some((q) => q.e.includes(mia)), sub: () => x.gs.map(casG) }))] : cat.slice(0, 24).map(cas);
    if (S.favs && mia) l.push({ t: "Favorita", i: "fav", puesto: esFav(mia.id), h: () => { tostada(esFav(mia.id) ? "Quitada de favoritos" : "Guardada en favoritos", "si", 2500); ponFav(mia.id); } });      // la escena que está puesta
    if (senF.length) l.unshift({ t: "Señales", i: "senal", puesto: !!S.sen, sub: itemsSen }); if (S.tes !== null) l.splice(senF.length ? 1 : 0, 0, { t: "Testigos", i: "g_averias", puesto: !!S.tes, cierra: true, h: () => abreTestigos() }); if (cat.length > 12) l.unshift(busca); l.push(verLista); return l;
  }
  // El botón de la izquierda: el menú. No se cierra solo: se van tocando cosas y se cierra tocando fuera o su botón.
  // Tres clases de casilla: las que encienden y apagan algo (se marcan en el acto y el visor confirma), las de "una entre varias" y las que hacen algo
  // y ya está (estas dos no se marcan hasta que el visor lo cuenta: por eso repintan la bandeja con lo que hay).
  // El orden del menú ☰: ocho apartados, cada cosa en uno solo. Aquí solo se reparte lo que itemsMenu prepara; lo que no esté en la lista sale suelto al final (no se pierde nada).
  const APARTADOS = [["Clase", "pizarra", ["Clase", "Juego"]], ["Cámara", "vista", ["Vista*", "Plano"]], ["Vehículos", "vehiculos", ["Vehículo", "Permiso", "Luces", "Ver*", "Rayos X"]], ["Tiempo y luz", "sol", ["Ambiente*"]],
    ["Analizar", "medida", ["Qué está pasando", "Comparar", "¿Y si…?", "El golpe", "Medir", "Norma"]], ["Consultar", "norma", ["Señales", "Testigos", "Taller"]], ["Reproducción", "reloj", ["Tiempo*"]], ["Pantalla", "ajustes", ["Calidad", "Aparatos", "Refrescar", "Enlace"]]];
  const NOM_AP = { "Vehículo": "Elegir vehículo", Permiso: "Qué conduces", Clase: "Pasos de la clase", Juego: "Juegos y preguntas", Calidad: "Calidad de imagen", Medir: "Medir distancias", Refrescar: "Recargar" };
  function enOrden(l) {
    if (S.esc) l.push({ t: "Qué está pasando", i: "lista", cierra: true, h: abreInfo }); if (senF.length) l.push({ t: "Señales", i: "senal", puesto: !!S.sen, cierra: true, h: () => abreSenales() });
    const hijos = (q) => (typeof q.sub === "function" ? q.sub() : q.sub || []), quedan = new Set(l), sale = [];
    for (const [t, i, de] of APARTADOS) {
      const s = []; for (const d of de) { const q = l.find((x) => x.t === d.replace("*", "")); if (!q) continue; quedan.delete(q); s.push(d.endsWith("*") ? () => hijos(q) : () => [{ ...q, t: NOM_AP[q.t] || q.t }]); }      // con *, lo de dentro sube un escalón
      if (!s.length) continue; const una = s.length === 1 && !de[0].endsWith("*"); sale.push({ t, i, puesto: de.some((d) => { const q = l.find((x) => x.t === d); return !!q && !!q.puesto && !["Permiso", "Aparatos"].includes(d); }), sub: () => { const h = s.flatMap((f) => f()); return una && h.length === 1 && h[0].sub ? hijos(h[0]) : h; } });
    }
    const con = [...quedan].filter((q) => q.primero); for (const q of con) quedan.delete(q); return [...con, ...sale, ...quedan];
  }
  function itemsMenu() {
    const orden = (m) => () => canal.manda(m), fija = (m) => () => { canal.manda(m); rehaceFan(); }, l = [], uno = (k, t, i, m, v) => ({ t, i, puesto: S[k] === v, h: fija(m) });
    const seg = () => S.modo === "seguir", den = () => S.modo === "dentro", ret = () => S.modo === "retro", Q = () => (quien === "todos" || actor(quien) ? quien : "todos");      // se miran al abrir cada submenú
    // Para quién: «Todos» y una casilla por vehículo (redondeadas, para que no se confundan con lo que se enciende). Solo cambian a quién se aplican las de al lado.
    const paraQuien = () => (S.actores.length < 2 ? [] : [{ t: "Todos", i: "todos", cl: "quien", puesto: Q() === "todos", h: () => { quien = "todos"; rehaceFan(); } }, ...S.actores.map((a) => ({ t: a.nombre || a.id, rot: "●", col: a.color, cl: "quien", puesto: Q() === a.id, h: () => { quien = a.id; rehaceFan(); } }))]);
    const ponlo = (k, id) => () => canal.manda({ t: "pon", k, id, v: !tiene(k, id) });      // se manda cómo tiene que quedar, no «cámbialo»: lo contrario de lo que enseña la casilla
    const pon = (k, t, i) => { const q = Q(); return { t, i, puesto: tiene(k, q), h: ponlo(k, q) }; };
    // Lo mismo, pero una casilla por vehículo (trayectorias y nombres): «Todos» y cada uno, que se encienden y se apagan.
    const cadaUno = (k) => [{ t: "Todos", i: "todos", puesto: tiene(k, "todos"), h: ponlo(k, "todos") }, ...S.actores.map((a) => ({ t: a.nombre || a.id, rot: "●", col: a.color, puesto: tiene(k, a.id), h: ponlo(k, a.id) }))];
    if (S.libre !== undefined) l.push({ t: "Conducir aquí", i: "conducir", primero: true, cierra: true, h: () => canal.manda({ t: "libre", q: "entra" }) });      // llevar tú el coche por esta calle
    if (S.paris) { const [f, d, li, mo] = S.paris, q = (k, v) => fija({ t: "paris", q: k, v });      // la plaza de Dénia, en 3D o con sus fotos
      l.push({ t: "Plaza París", i: "plano", puesto: !!f, sub: () => [{ t: "Foto real", i: "sol", puesto: !!S.paris?.[0], h: () => canal.manda({ t: "paris", q: "foto", v: !S.paris[0] }) }, { t: "Detalle 3D", i: "casas", puesto: !!S.paris?.[1], h: () => canal.manda({ t: "paris", q: "detalle", v: !S.paris[1] }) }, { t: "LiDAR", i: "nombres", puesto: !!S.paris?.[2], h: () => canal.manda({ t: "paris", q: "lidar", v: !S.paris[2] }) },
        { t: "Ver la plaza", i: "arriba", h: q("plaza") }, { t: "Punto a pie siguiente", i: "sigue", h: q("pie") }, { t: "Foto de calle siguiente", i: "avanza", h: q("calle") }, ...(S.paris?.[3] ? [{ t: "Salir a la vista", i: "retro", h: q("sale") }] : [])] }); }
    // Modo clase: los mismos tres pasos que la barra de la pantalla. La bandeja no se cierra, para poder ir tocando.
    if (S.clase) l.push({ t: "Clase", i: "pizarra", sub: () => [{ t: "Anterior", i: "retro", h: fija({ t: "clase", q: "ant" }) }, { t: "Siguiente momento", i: "sigue", h: fija({ t: "clase", q: "mom" }) }, { t: "Siguiente escena", i: "avanza", h: fija({ t: "clase", q: "esc" }) }, { t: "Letra grande", i: "nombres", puesto: !!S.letra, h: () => canal.manda({ t: "letra", si: !S.letra }) },
      ...(S.enClase === undefined ? [] : [{ t: "Pantalla de clase", i: "plano", puesto: !!S.enClase, h: () => canal.manda({ t: "modoClase", si: !S.enClase }) }]), ...(S.mia && escena() ? [{ t: "En mi clase", i: "pizarra", puesto: enMia(S.esc), h: () => ponMia(S.esc) }] : [])] });
    // La clase juega (sala.js de la pantalla): lanzar la pregunta, cerrar respuestas y pasar al siguiente caso, sin volver a la mesa.
    if (S.clase) l.push({ t: "Juego", i: "momento", sub: () => [{ t: "Modos de clase", i: "pizarra", cierra: true, h: () => (S.modos ? modos.abreModo() : modos.abreModos()) }].concat([["Seguir", "sigue", "sigue"], ["Preguntar esta escena", "ysi", "una"], ["Conducir esta escena", "conducir", "conduce"], ["Llegar vivos: mi clase", "pizarra", "hoy"], ["Llegar vivos: al azar", "todos", "azar"], ["Ver el código", "lupa", "abre"], ["Salir del juego", "retro", "salir"]].map(([t, i, q]) => ({ t, i, h: fija({ t: "sala", q }) }))) });
    // Permiso: qué vehículo llevas tú. La escena sigue en el mismo segundo y con la misma cámara.
    if (permisos.length) l.push({ t: "Permiso", i: ICO["p_" + S.permiso] ? "p_" + S.permiso : "p_B", puesto: conPermiso(), sub: () => [...permisos.map((q) => ({ t: q.corto + " · " + q.nombre, i: ICO["p_" + q.id] ? "p_" + q.id : "p_B", puesto: S.permiso === q.id, h: fija({ t: "permiso", p: q.id }) })), { t: "Qué deja llevar", i: "norma", cierra: true, h: abrePermiso }, { t: "Escenas con él", i: "lista", apagado: !conPermiso(), cierra: true, h: () => { soloPerm = true; abreEscenas(); } }] });
    // Vista: una sola cosa marcada a la vez. «Fijar posición» sigue al vehículo desde donde se está mirando; "respira" cuando se ha movido la vista a mano.
    l.push({ t: "Vista", i: "vista", sub: () => [uno("modo", "Libre", "girar", { t: "modo", m: "libre" }, "libre"), uno("modo", "Desde arriba", "arriba", { t: "modo", m: "planta" }, "planta"),
      { t: "Seguir", i: "seguir", puesto: seg() && S.lado !== "fijo", sub: () => [["F", "De frente", "#ffb224"], ["T", "Por detrás", "#b48cff"], ["D", "Lado derecho", "#ff6b6b"], ["I", "Lado izquierdo", "#3fd6d0"], ["A", "Desde arriba", "#e8edf2"]].map(([e, t, col]) => ({ t, rot: e, col, puesto: seg() && S.lado === e, h: fija({ t: "lado", l: e }) })) },      // las letras y los colores de la bola
      { t: "Desde dentro", i: "conducir", puesto: den(), sub: () => [["F", "De frente", "flArr"], ["T", "Hacia atrás", "flAba"], ["D", "Lado derecho", "flDer"], ["I", "Lado izquierdo", "flIzq"], ["O", "Seguir al otro", "seguir"]].map(([e, t, i]) => ({ t, i, puesto: den() && (S.mirar || "F") === e, h: () => { if (!den()) canal.manda({ t: "modo", m: "dentro" }); canal.manda({ t: "mirar", l: e }); rehaceFan(); } })) },
      ...(S.actores.filter((a) => !a.quieto || a.id === S.sel).length < 2 ? [] : [{ t: "Con los ojos de", i: "zonas", puesto: den(), sub: () => S.actores.filter((a) => !a.quieto || a.id === S.sel).map((a) => ({ t: a.nombre || a.id, rot: "●", col: a.color, puesto: den() && a.id === S.sel, h: fija({ t: "ojos", id: a.id }) })) }]),
      { t: "Retrovisores", i: "espejo", puesto: ret(), apagado: !S.espejos.length, sub: () => S.espejos.filter((n) => NOM_ESPEJO[n]).map((n) => ({ t: NOM_ESPEJO[n], i: "espejo", puesto: ret() && S.espejo === n, h: fija({ t: "espejo", n }) })).concat(S.espPan === undefined ? [] : [{ t: "Traer a pantalla", i: "espPan", puesto: !!S.espPan && dentro(), h: () => { canal.manda({ t: "espPan", v: !(S.espPan && dentro()) }); rehaceFan(); } }]).concat(S.pestana === undefined ? [] : [{ t: "Pestaña de noche", i: "luna", puesto: !!S.pestana, h: () => { canal.manda({ t: "pestana", v: !S.pestana }); rehaceFan(); } }]).concat(!S.regula ? [] : [{ t: "Regular", i: "ajustes", puesto: ret() && !!(+S.regula[0] || +S.regula[1]), apagado: !ret(), sub: () => [["Izquierda", "flIzq", 1, 0], ["Derecha", "flDer", -1, 0], ["Arriba", "flArr", 0, 1], ["Abajo", "flAba", 0, -1]].map(([t, i, h, v]) => ({ t, i, h: orden({ t: "regula", n: S.espejo, h: 2 * h, v }) })).concat([{ t: "Como de serie", i: "atrasR", apagado: !(+S.regula[0] || +S.regula[1]), h: fija({ t: "regula", n: S.espejo, cero: true }) }]) }]) },      // en su cristal reflejan siempre; esto los saca además en recuadros (como en la pantalla grande, solo desde dentro)
      ...(S.cuadro === undefined ? [] : [{ t: "Cuadro en pantalla", i: "cuadroM", puesto: !!S.cuadro, h: () => { canal.manda({ t: "cuadro", v: !S.cuadro }); rehaceFan(); } }]),      // velocímetro, vueltas y testigos del vehículo elegido
      ...(MARCO === "menu" ? [] : [{ t: "Bola grande", i: "girar", puesto: document.body.classList.contains("bolaGrande"), h: () => { const si = document.body.classList.toggle("bolaGrande"); try { localStorage.setItem("mandovial.bola", si ? "1" : ""); } catch (err) { /* vale mientras no se cierre */ } window.dispatchEvent(new Event("resize")); pinta(); rehaceFan(); } }]),      // para girar la vista con más tino
      ...(S.casas !== undefined ? [{ t: "Edificios que se hunden", i: "casas", puesto: !!S.casas, h: () => { canal.manda({ t: "casas", v: !S.casas }); rehaceFan(); } }] : []),      // si tapan la vista
      { t: "Fijar posición", i: "fijar", puesto: seg() && S.lado === "fijo", cl: S.modo === "libre" && S.tocada ? "respira" : "", h: fija({ t: "lado", l: "fijo" }) },
      ...(S.vent ? [{ t: "Vista pequeña", i: "ventana", puesto: S.vent.length > 0, sub: () => [{ t: "Desde arriba", i: "arriba", puesto: S.vent.includes("planta"), h: orden({ t: "ventana", q: "planta" }) }, ...S.actores.map((a) => ({ t: "Dentro: " + (a.nombre || a.id), rot: "●", col: a.color, puesto: S.vent.includes(a.id), h: orden({ t: "ventana", q: a.id }) })), { t: "Quitar todas", i: "borrar", apagado: !S.vent.length, h: fija({ t: "ventana", q: "" }) }] }] : [])] });      // hasta dos a la vez que la principal; con dos puestas, la nueva quita la más antigua
    if (S.aps) l.push({ t: "Aparatos", i: "ventana", puesto: S.aps.length > 1, cierra: true, h: () => aparatos.abre() });      // qué hace cada aparato conectado: pantalla, mando… y cambiarlo
    if (S.comp && S.comp.hay) l.push({ t: "Comparar", i: "g_tresfrenadas", puesto: !!S.comp.si, h: fija({ t: "compara" }) });      // las versiones a la vez, en la pantalla partida
    if (S.tes !== null) l.push({ t: "Testigos", i: "g_averias", puesto: !!S.tes, cierra: true, h: () => abreTestigos() });      // las luces del cuadro
    l.push({ t: "Vehículo", i: "vehiculos", sub: () => S.actores.map((a) => ({ t: a.nombre || a.id, rot: "●", col: a.color, puesto: a.id === S.sel, h: fija({ t: "sel", id: a.id }) })) });
    // Luces: primero para quién y, en el mismo sitio, las luces y las señales (intermitentes, emergencia, freno y marcha atrás).
    l.push({ t: "Luces", i: "faro", sub: () => [...paraQuien(), pon("sin", "Sin luces", "sinLuz"), pon("auto", "Automáticas", "luzAuto"), pon("pos", "Posición", "luzPos"), pon("cruce", "Cortas", "luzCorta"), pon("carretera", "Largas", "faro"), pon("nieblaDel", "Antiniebla del.", "luzNieD"), pon("nieblaTras", "Antiniebla tras.", "luzNieT"),
      pon("intIzq", "Interm. izq.", "intIzq"), pon("intDer", "Interm. der.", "intDer"), pon("emerg", "Emergencia", "emerg"), pon("freno", "Freno", "freno"), pon("atras", "Marcha atrás", "atrasR")] });
    if (S.hora) l.push({ t: "Ambiente", i: "sol", sub: () => [{ t: "Hora del día", i: (NOM_AMB[S.hora] || NOM_AMB.dia)[1], sub: () => ["dia", ...(lista(S.ambs).includes("amanecer") ? ["amanecer"] : []), "atardecer", "noche"].map((a) => uno("hora", NOM_AMB[a][0], NOM_AMB[a][1], { t: "hora", h: a }, a)) },      // la hora por un lado y el tiempo por otro
      { t: "Lluvia, niebla, nieve", i: "lluvia", puesto: TIEMPOS.some(([k]) => S.tiempo[k] > 0.005), sub: () => [...TIEMPOS.map(([k, n]) => ({ t: n, i: k, puesto: S.tiempo[k] > 0.005, h: fija({ t: "amb", a: k }) })), { t: "Cantidad", i: "ajustes", cierra: true, h: abreTiempo }, { t: "Despejado", i: "quitar", apagado: !TIEMPOS.some(([k]) => S.tiempo[k] > 0.005), h: fija({ t: "tiempo", q: DESPEJA }) }] },
      ...(S.cristal ? [{ t: S.visera ? "Visera del casco" : "Parabrisas", i: "g_cristal", puesto: !!S.cristal.mano, cierra: true, h: abreLuna }] : []), ...(S.ojos ? [{ t: "Vista del conductor", i: "g_vista", puesto: malVe(S.ojos), cierra: true, h: abreOjos }] : []), ...(S.vida !== undefined ? [{ t: "Entorno con vida", i: "vida", puesto: !!S.vida, h: () => canal.manda({ t: "vida", v: !S.vida }) }] : []), { t: "Brillo y luces", i: "calidad", cierra: true, h: abreAjustes }] });
    else l.push({ t: "Ambiente", i: "sol", sub: () => [...(lista(S.ambs).length ? S.ambs : ["dia", "atardecer", "noche", "niebla"]).map((a) => { const [n, i] = NOM_AMB[a] || [String(a)[0].toUpperCase() + String(a).slice(1), "sol"]; return uno("amb", n, i, { t: "amb", a }, a); }),
      { t: "Ajustes", i: "ajustes", cierra: true, h: abreAjustes }] });
    if (S.hayTa) l.push({ t: "Taller", i: "taller", puesto: !!S.ta, cierra: true, h: () => hojaT.abre() });      // guías del coche paso a paso
    if (S.rx !== undefined && !S.ta) l.push({ t: "Rayos X", i: "rayosx", puesto: !!S.rx, h: () => canal.manda({ t: "rayos", v: !S.rx }) });
    l.push({ t: "Ver", i: "zonas", sub: () => [
      { t: "Zonas de visión", i: "zonas", puesto: !!S.zonas, sub: () => [...paraQuien(), pon("zonas", "Encendidas", "zonas"), pon("zDel", "Delante", "zDel"), pon("zLat", "Lados", "zLat"), pon("zTras", "Detrás", "zTras")] },
      { t: "Trayectorias", i: "rutas", puesto: !!S.rutas, sub: () => cadaUno("ruta") },
      { t: "Nombres", i: "nombres", puesto: !!S.nombres, sub: () => [...cadaUno("nombre"), { t: "Cambiar nombre", i: "lapiz", cierra: true, h: abreNombres }] },
      ...(S.metros ? [{ t: "Metros de frenada", i: "g_frenada", puesto: S.metros !== "no", sub: () => [uno("metros", "No", "quitar", { t: "metros", m: "no" }, "no"), uno("metros", "Sí", "g_frenada", { t: "metros", m: "si" }, "si"), uno("metros", "Comparar", "medida", { t: "metros", m: "comp" }, "comp")] }] : [])] });      // solo en las escenas con frenada; «Comparar» pone al lado los de la otra versión
    // Tiempo: velocidades, marcadores, bucle y capturas de momento. (Los saltos de uno y de cinco fotogramas están a la vista, a los lados de Reproducir.)
    l.push({ t: "Tiempo", i: "reloj", sub: () => [...[0.1, ...VELS].map((v) => uno("vel", "×" + String(v).replace(".", ","), "reloj", { t: "vel", v }, v)),
      { t: "Marcadores", i: "marca", puesto: S.marc.length > 0, sub: () => [{ t: "Marcar aquí", i: "marca", h: fija({ t: "marca" }) }, { t: "Marca anterior", i: "marcaAnt", apagado: !S.marc.length, h: fija({ t: "marcaIr", d: -1 }) }, { t: "Marca siguiente", i: "marcaSig", apagado: !S.marc.length, h: fija({ t: "marcaIr", d: 1 }) }, { t: "Quitar marcas", i: "borrar", apagado: !S.marc.length, h: fija({ t: "marcasFuera" }) }] },
      { t: "Bucle", i: "bucle", puesto: S.bucle === "todo" || S.bucle === "marc", sub: () => [uno("bucle", "No", "quitar", { t: "bucle", b: "no" }, "no"), uno("bucle", "Toda la escena", "bucle", { t: "bucle", b: "todo" }, "todo"),
        { t: "Entre marcas", i: "marca", puesto: S.bucle === "marc", h: () => { canal.manda({ t: "bucle", b: "marc" }); if (S.marc.length < 2) tostada("Para repetir un trozo, pon antes dos marcas: Reproducción › Marcadores › Marcar aquí.", "", 5000); rehaceFan(); } }] },
      { t: "Capturas", i: "fotos", puesto: S.fotos.length > 0, sub: () => [{ t: "Capturar momento", i: "fotos", h: fija({ t: "foto" }) }, ...S.fotos.slice(0, 20).map((s, k) => ({ t: coma(s, 2) + " s", rot: String(k + 1), h: fija({ t: "fotoIr", i: k }) })), { t: "Quitar capturas", i: "borrar", apagado: !S.fotos.length, h: fija({ t: "fotoQuita", i: -1 }) }] }] });
    l.push({ t: "¿Y si…?", i: "ysi", cierra: true, h: abreDesf });      // adelantar o retrasar la llegada de cada vehículo
    l.push({ t: "Medir", i: "medida", puesto: S.reglas.length > 0, sub: () => [{ t: "Entre dos puntos", i: "medida", cierra: true, h: MARCO === "menu" ? () => canal.manda({ t: "mide" }) : empiezaMedir }, { t: "Quitar medidas", i: "borrar", apagado: !S.reglas.length, h: fija({ t: "reglaQuita", i: -1 }) }] });
    l.push({ t: "Calidad", i: "calidad", sub: () => [["auto", "Automática"], ["2", "Alta"], ["1", "Media"], ["0", "Baja"]].map(([c, t]) => uno("cal", t, "calidad", { t: "cal", q: c }, c)).concat(S.ocl === undefined ? [] : [{ t: "Sombra en rincones", i: "zonas", puesto: !!S.ocl, h: () => { canal.manda({ t: "ocl", v: S.ocl ? 0 : 1 }); rehaceFan(); } }]) });
    l.push(MARCO === "menu" ? { t: "Plano", i: "plano", puesto: !!S.vent && S.vent.includes("planta"), h: orden({ t: "ventana", q: "planta" }) } : { t: "Plano", i: "plano", puesto: grande(), h: () => planoGrande(!grande()) });
    if (S.golpe) l.push({ t: "El golpe", i: "golpe", cierra: true, h: abreGolpe });      // solo si la escena acaba en golpe
    if (S.rec) l.push({ t: "Reconstrucción", i: "marcaAnt", puesto: !!S.rec.fase, cierra: true, h: abreRecon });      // hasta cuándo se evitaba frenando
    l.push({ t: "Norma", i: "norma", cierra: true, h: abreNorma });
    if (!MARCO) l.push({ t: "Refrescar", i: "girar", sub: [      // volver a cargar la página (para coger la última versión) sin perder el enlace
      { t: "Pantalla grande", i: "plano", cierra: true, h: orden({ t: "recarga" }) },
      { t: "Este mando", i: "enlace", cierra: true, h: () => { location.replace(location.pathname + "?sala=" + sala + (via === "bc" ? "&via=bc" : "") + "&v=" + Date.now()); } }] });
    if (!MARCO) l.push({ t: "Enlace", i: "enlace", cierra: true, h: abreEnlace }); return enOrden(l);
  }
  const NOM_AMB = { dia: ["Día", "sol"], amanecer: ["Amanecer", "amanecer"], atardecer: ["Atardecer", "atardecer"], noche: ["Noche", "luna"], niebla: ["Niebla", "niebla"], lluvia: ["Lluvia", "lluvia"], granizo: ["Granizo", "granizo"], nieve: ["Nieve", "nieve"] };
  const NOM_ESPEJO = { izq: "Izquierdo", int: "Interior", der: "Derecho" };

  // ---------- Conducir: el teléfono es el volante y los pedales ----------
  const conduzco = (() => {
    let caja = null, d = {}, e = {}, envio = 0, dedoV = null, ultAv = 0; const M = { g: 0, a: 0, v: 0, f: 0 }, CAM = { detras: "Detrás", dentro: "Dentro", arriba: "Arriba" }, NIV = { poco: "Tráfico tranquilo", normal: "Tráfico normal", mucho: "Mucho tráfico" };
    const manda = (q, v) => canal.manda({ t: "libre", q, v }), mov = () => canal.manda({ t: "libre", q: "maneja", ...M, v: +M.v.toFixed(2) }, true);
    const vibra = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (err) { /* sin vibración */ } };
    function monta() {
      if (!document.getElementById("condCSS")) document.head.append(el("style", { id: "condCSS", textContent: `
#cond { position: fixed; inset: 0; z-index: 25; background: #14181c; display: grid; grid-template-rows: auto 1fr; padding: max(8px, var(--st)) max(10px, var(--sr)) max(10px, var(--sb)) max(10px, var(--sl)); gap: 8px; touch-action: none; -webkit-user-select: none; user-select: none; overflow: hidden; }
#cond .fila { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; justify-content: center; } #cond button { min-height: 44px; touch-action: none; } #cond .kmh { min-width: 92px; text-align: center; font-variant-numeric: tabular-nums; font-size: 30px; font-weight: 650; line-height: 1; } #cond .kmh small { font-size: 12px; font-weight: 400; color: var(--suave, #9aa7b1); display: block; } #cond .kmh.pasa { color: #ff8a80; }
#cond .campo { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; min-height: 0; } #cond .lado { display: flex; flex-direction: column; gap: 10px; min-height: 0; }
#cond .vol { flex: 1; min-height: 0; border: 1px solid rgba(214,222,228,.2); border-radius: 18px; background: #1c2126; display: grid; place-items: center; position: relative; overflow: hidden; } #cond .vol svg { width: min(78%, 40vh, 230px); height: auto; transition: transform .06s linear; pointer-events: none; } #cond .vol span { position: absolute; bottom: 8px; left: 0; right: 0; text-align: center; font-size: 12px; color: #9aa7b1; pointer-events: none; }
#cond .ped { flex: 1; border-radius: 18px; font-size: 20px; font-weight: 600; background: #1f262c; } #cond .ped.gas { flex: 1.5; background: #1d3a2a; border-color: #3f9c68; } #cond .ped.fre { background: #40211f; border-color: #a5443d; } #cond .ped.on { filter: brightness(1.6); } #cond .fila button.on:not(.int) { background: #2f6fd6; border-color: #6aa2ff; color: #fff; }
#cond .int { flex: 1; min-width: 56px; font-size: 24px; } #cond .int.da { color: #46e07c; border-color: #46e07c; } #cond .av { min-height: 24px; text-align: center; font-size: 15px; flex-basis: 100%; } #cond .av.mal { color: #ff9c94; } #cond .av.bien { color: #7be3a1; }
#cond .fin { position: absolute; inset: 0; background: rgba(16,19,22,.9); display: flex; flex-direction: column; gap: 10px; align-items: center; justify-content: center; font-size: 19px; } #cond .fin[hidden] { display: none; } #cond .fin button { min-width: 220px; min-height: 54px; }` }));
      const b = (t, h, cl) => el("button", { type: "button", textContent: t, className: cl || "", onclick: h }), man = (n, on, off) => { n.addEventListener("pointerdown", (x) => { x.preventDefault(); try { n.setPointerCapture(x.pointerId); } catch (err) { /* puntero de prueba */ } n.classList.add("on"); on(); }); for (const q of ["pointerup", "pointercancel", "lostpointercapture"]) n.addEventListener(q, () => { if (!n.classList.contains("on")) return; n.classList.remove("on"); off(); }); n.addEventListener("contextmenu", (x) => x.preventDefault()); return n; };
      e.kmh = el("div", { className: "kmh" }); e.av = el("div", { className: "av" }); e.izq = b("◀", () => manda("inter", "izq"), "int"); e.der = b("▶", () => manda("inter", "der"), "int"); e.eme = b("⚠", () => manda("inter", "emerg"), "int"); e.cam = b("", () => manda("cam")); e.niv = b("", () => manda("nivel")); e.zon = b("Zonas", () => manda("zonas", !d.zonas)); e.esc = b("", () => manda("escuela", !d.esc));
      const reb = man(el("button", { type: "button", textContent: "↶ Rebobinar" }), () => manda("reb", 1), () => manda("reb", 0));
      e.vol = el("div", { className: "vol" }); e.vol.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="#cfd6dc" stroke-width="10"/><path d="M12 56h36a13 13 0 0 1 24 0h36M56 74l-6 32M64 74l6 32" fill="none" stroke="#cfd6dc" stroke-width="9" stroke-linecap="round"/><circle cx="60" cy="13" r="3.500" fill="#ffb224"/></svg><span>Desliza a los lados para girar</span>'; e.vol.setAttribute("aria-label", "Volante");
      const giro = (x) => { if (!dedoV) return; M.v = entre((x.clientX - dedoV.x) / Math.max(60, e.vol.clientWidth * 0.36), -1, 1); M.v = Math.sign(M.v) * Math.pow(Math.abs(M.v), 1.25); e.vol.firstChild.style.transform = "rotate(" + M.v * 130 + "deg)"; mov(); };
      e.vol.addEventListener("pointerdown", (x) => { x.preventDefault(); dedoV = { id: x.pointerId, x: x.clientX }; try { e.vol.setPointerCapture(x.pointerId); } catch (err) { /* puntero de prueba */ } }); e.vol.addEventListener("pointermove", (x) => { if (dedoV && x.pointerId === dedoV.id) giro(x); }); for (const q of ["pointerup", "pointercancel"]) e.vol.addEventListener(q, (x) => { if (!dedoV || x.pointerId !== dedoV.id) return; dedoV = null; M.v = 0; e.vol.firstChild.style.transform = ""; mov(); });
      const fre = man(el("button", { type: "button", className: "ped fre", textContent: "Freno" }), () => { M.a = 1; vibra(8); mov(); }, () => { M.a = 0; mov(); }), gas = man(el("button", { type: "button", className: "ped gas", textContent: "Gas" }), () => { M.g = 1; vibra(8); mov(); }, () => { M.g = 0; mov(); });
      e.finT = el("div", {}); e.fin = el("div", { className: "fin", hidden: true }, e.finT, b("↶ Volver a antes", () => manda("antes"), "on"), b("Empezar otra vez", () => manda("otra")), b("Salir", () => manda("sale")));
      caja = el("div", { id: "cond" }, el("div", { className: "fila" }, e.kmh, e.cam, reb, e.esc, e.zon, e.niv, b("Salir", () => manda("sale")), e.av), el("div", { className: "campo" }, el("div", { className: "lado" }, e.vol, el("div", { className: "fila" }, e.izq, e.eme, e.der)), el("div", { className: "lado" }, gas, fre)), e.fin); document.body.append(caja);
    }
    const sitio = () => { if (!caja) return; e.av.className = "av"; e.av.textContent = d.calle && d.esc === 0 ? d.calle : d.calle ? d.calle + " · Resueltos: " + (d.res || 0) + " · Fallos: " + (d.faltas || 0) : ""; };      // en el barrio: por qué calle vas
    function pinta2() {
      if (!caja) return; e.kmh.replaceChildren(String(d.v || 0), el("small", { textContent: (d.atras ? "marcha atrás" : "km/h") + (d.lim ? " · máx. " + d.lim : "") })); e.kmh.classList.toggle("pasa", !!d.lim && d.v > d.lim + 3); const em = d.inter === "emerg"; e.izq.classList.toggle("da", em || d.inter === "izq"); e.der.classList.toggle("da", em || d.inter === "der"); e.eme.classList.toggle("da", em);
      e.cam.textContent = CAM[d.cam] || "Cámara"; e.niv.textContent = NIV[d.nivel] || "Tráfico"; e.zon.classList.toggle("on", !!d.zonas); e.esc.textContent = d.esc === 0 ? "Libre" : "Autoescuela"; e.esc.classList.toggle("on", d.esc !== 0); e.esc.hidden = d.esc === undefined; e.fin.hidden = !d.choque; e.finT.textContent = d.choque === 2 ? "Has atropellado a una persona" : "Has chocado";
      const a = Array.isArray(d.av) ? d.av : null; if (a && a[0] !== ultAv) { ultAv = a[0]; e.av.textContent = texto(a[1]); e.av.className = "av " + (a[2] ? "bien" : "mal"); if (!a[2]) vibra(60); clearTimeout(e.tA); e.tA = setTimeout(() => { e.tA = 0; sitio(); }, 4000); } else if (!e.tA) sitio();
    }
    return {
      pon(si) { si = si && MARCO !== "menu"; if (si === !!caja) return; if (si) { cierraFan(); cierraHoja(); ultAv = 0; d = {}; monta(); pinta2(); envio = setInterval(() => { if (M.g || M.a || M.v) mov(); }, 200); } else { clearInterval(envio); caja.remove(); caja = null; dedoV = null; M.g = M.a = M.v = M.f = 0; } },
      dato(m) { d = m; pinta2(); }, get abierto() { return !!caja; },
    };
  })();

  let pedido = false; function pinta() { if (pedido) return; pedido = true; requestAnimationFrame(() => { pedido = false; pintaPlano(); pintaBola(); }); }
  // Al cambiar el tamaño de la pantalla (girar el móvil, pantalla completa, la barra del navegador que se esconde) el plano cambia de tamaño poco a poco:
  // se repinta mientras dura, para que el dibujo no se quede estirado con las medidas de antes.
  let tTam = 0; const alCambiarTam = () => { const t0 = performance.now(); clearTimeout(tTam); (function sigue() { pinta(); if (performance.now() - t0 < 400) tTam = setTimeout(sigue, 40); })(); };
  window.addEventListener("resize", alCambiarTam); for (const n of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(n, () => { ponBola(); alCambiarTam(); });
  for (const [id, i] of [["tIni", "inicio"], ["tAtr5", "retro"], ["tAtr", "fotA"], ["tDel", "fotD"], ["tDel5", "avanza"]]) $(id).innerHTML = icoDe(i);
  botones(); pintaEstado(); pintaMitades(); pintaTiempo(); pinta();
  canal = abreCanal({ sala, papel: "mando", via, recibe, estado: alEstado });
  window.__mando = { pomo: (n) => { const p = pomos.find((q) => q.n === n); return p && [p.x / dpr, p.y / dpr]; }, S, cam, T, pos, canal, sala, fan: () => fan, itemsMas, itemsMenu, planoGrande, abreEscenas, abreSenales, abreTestigos, abreMenuEn, recientes: () => recientes, ex: () => ex, mapaZ: () => mapaZ, tamMapa: () => mapa && [mapa[0].naturalWidth || mapa[0].width, mapa[0].naturalHeight || mapa[0].height], losa: () => losa && { esc: losa.esc, W: losa.W, H: losa.H, ms: msLosa, lineas: !!mapaL }, cat: () => cat, grupos: () => grupos, quien: () => quien, midiendo: () => midiendo, icono: (k) => icoDe(k), enlazado: () => enlazado, geo: () => ({ esc, cx, cz, dpr, W: lz.width, H: lz.height, aMano, sigueV }), pintaAhora: () => { pedido = false; pintaPlano(); pintaBola(); } };
}
