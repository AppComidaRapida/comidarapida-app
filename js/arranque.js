// Arranque: service worker, instalación como app y sesión (rol del usuario).
import { auth, onAuthStateChanged, signInAnonymously } from "./firebase.js";
import { setState } from "./state.js";
import { obtenerMenu, obtenerPerfil } from "./datos.js";
import { toast } from "./ui.js";

// Rol = cliente (sesión anónima o sin perfil) | admin | repartidor (según usuarios/{uid}).
export async function cargarSesion(user) {
  let perfil = null, rol = "cliente";
  if (user && !user.isAnonymous) {
    try {
      perfil = await obtenerPerfil(user.uid);
      if (!perfil) toast(`No existe el documento usuarios/${user.uid}. Su ID debe ser exactamente ese.`, "error");
      else if (perfil.rol) rol = perfil.rol;
    } catch (e) {
      console.error("Perfil:", e);
      toast("No se pudo leer tu perfil: " + e.code, "error");
    }
    console.log("Sesión:", user.email, user.uid, "rol:", rol);
  }
  setState({ usuario: user, perfil, rol });
}

function prepararPWA() {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("service-worker.js").catch((e) => console.warn("SW:", e.message));
  }
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); setState({ instalable: e }); });
}

export function iniciar() {
  prepararPWA();
  return new Promise((listo) => {
    let primera = true;
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        try { await signInAnonymously(auth); }
        catch (e) { console.error(e); toast("No se pudo iniciar sesión. Activa el acceso anónimo en Firebase.", "error"); listo(); }
        return;
      }
      await cargarSesion(user);
      if (primera) { primera = false; setState({ menu: await obtenerMenu() }); listo(); }
    });
  });
}
