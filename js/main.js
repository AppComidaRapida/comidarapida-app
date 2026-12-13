// Punto de entrada: cabecera, rutas por hash (#/, #/acceso, #/admin, #/reparto) y permisos por rol.
import { iniciar } from "./arranque.js";
import { auth, signOut } from "./firebase.js";
import { getState, subscribe, setState } from "./state.js";
import { $, esc, limpiarVista } from "./ui.js";

const VISTAS = {
  "": () => import("./views/cliente.js"),
  acceso: () => import("./views/acceso.js"),
  admin: () => import("./views/admin.js"),
  reparto: () => import("./views/repartidor.js")
};
const PERMISOS = { admin: (s) => s.rol === "admin", reparto: (s) => s.rol === "repartidor" };

function cabecera(ruta) {
  const s = getState();
  const enlace = (hash, txt, r) => `<a href="#/${hash}" class="${ruta === r ? "activa" : ""}">${txt}</a>`;
  $("#cabecera").innerHTML = `
    <a class="marca" href="#/">Brasa Express</a>
    <nav aria-label="Principal">
      ${enlace("", "Pedir", "")}
      ${s.rol === "admin" ? enlace("admin", "Administración", "admin") : ""}
      ${s.rol === "repartidor" ? enlace("reparto", "Reparto", "reparto") : ""}
      ${s.rol === "cliente" ? enlace("acceso", "Personal", "acceso") : `<button id="salir">Salir (${esc(s.perfil?.nombre || s.rol)})</button>`}
      ${s.instalable ? `<button id="instalar">Instalar app</button>` : ""}
    </nav>`;
}

async function router() {
  const ruta = location.hash.replace(/^#\/?/, "");
  const s = getState();
  if (PERMISOS[ruta] && !PERMISOS[ruta](s)) { location.hash = "#/acceso"; return; }
  limpiarVista();
  const clave = ruta in VISTAS ? ruta : "";
  cabecera(clave);
  const vista = $("#vista");
  vista.innerHTML = `<p class="cargando">Cargando…</p>`;
  const modulo = await VISTAS[clave]();
  vista.innerHTML = "";
  modulo.montar(vista);
}

document.addEventListener("click", async (e) => {
  if (e.target.id === "salir") { await signOut(auth); location.hash = "#/"; }
  if (e.target.id === "instalar") {
    const ev = getState().instalable; setState({ instalable: null });
    ev?.prompt();
  }
});

// Si cambia la sesión o el rol, se vuelve a evaluar la ruta.
let ultima = "";
subscribe((s) => {
  const clave = `${s.usuario?.uid}|${s.rol}|${s.perfil?.activo}|${!!s.instalable}`;
  if (clave !== ultima) { const primera = ultima === ""; ultima = clave; if (!primera) router(); }
});
window.addEventListener("hashchange", router);
iniciar().then(router);
