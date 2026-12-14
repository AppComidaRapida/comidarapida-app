// Ingreso del personal (administrador y repartidores) y registro de repartidores.
import { auth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "../firebase.js";
import { crearPerfilRepartidor } from "../datos.js";
import { cargarSesion } from "../arranque.js";
import { getState } from "../state.js";

export function montar(raiz) {
  const s = getState();
  if (s.rol === "admin" || s.rol === "repartidor") { location.hash = s.rol === "admin" ? "#/admin" : "#/reparto"; return; }
  let registro = false;
  const pintar = () => {
    raiz.innerHTML = `
    <section class="acceso">
      <h2>${registro ? "Registro de repartidor" : "Ingreso del personal"}</h2>
      ${registro ? `<label>Nombre completo <input id="a-nombre" autocomplete="name"></label>` : ""}
      <label>Correo <input id="a-correo" type="email" autocomplete="username"></label>
      <label>Contraseña <input id="a-clave" type="password" autocomplete="${registro ? "new-password" : "current-password"}" minlength="6"></label>
      <button id="a-ok" class="primario">${registro ? "Solicitar acceso" : "Entrar"}</button>
      <p id="a-msg" class="msg error" role="status"></p>
      <button id="a-cambiar" class="secundario">${registro ? "Ya tengo cuenta" : "Quiero ser repartidor"}</button>
    </section>`;
    const msg = (t) => { raiz.querySelector("#a-msg").textContent = t; };
    raiz.querySelector("#a-cambiar").onclick = () => { registro = !registro; pintar(); };
    raiz.querySelector("#a-ok").onclick = async () => {
      const correo = raiz.querySelector("#a-correo").value.trim(), clave = raiz.querySelector("#a-clave").value;
      const nombre = raiz.querySelector("#a-nombre")?.value.trim();
      if (!correo || clave.length < 6) return msg("Escribe tu correo y una contraseña de al menos 6 caracteres.");
      if (registro && !nombre) return msg("Escribe tu nombre.");
      try {
        if (registro) {
          const cred = await createUserWithEmailAndPassword(auth, correo, clave);
          await crearPerfilRepartidor(cred.user.uid, nombre, correo);
          await cargarSesion(cred.user);
        } else {
          const cred = await signInWithEmailAndPassword(auth, correo, clave);
          await cargarSesion(cred.user); // espera a leer el rol antes de redirigir
        }
        const r = getState().rol;
        if (r === "cliente") return msg("Ingresaste, pero esta cuenta no tiene un rol asignado. Revisa el documento usuarios/{UID}.");
        location.hash = r === "admin" ? "#/admin" : r === "repartidor" ? "#/reparto" : "#/";
      } catch (e) {
        msg(e.code === "auth/email-already-in-use" ? "Ese correo ya está registrado."
          : e.code?.startsWith("auth/") ? "Correo o contraseña incorrectos." : "No se pudo completar la acción.");
      }
    };
  };
  pintar();
}
