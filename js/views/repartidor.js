// Vista del REPARTIDOR: toma pedidos a domicilio que están listos y cierra sus entregas.
import { getState } from "../state.js";
import { escucharDisponibles, escucharMisEntregas, tomarPedido, cambiarEstado } from "../datos.js";
import { esc, dinero, alLimpiar, toast } from "../ui.js";

export function montar(raiz) {
  const { usuario, perfil } = getState();
  if (!perfil?.activo) {
    raiz.innerHTML = `<section class="aviso"><h2>Cuenta pendiente</h2>
      <p>Tu registro fue recibido. El administrador debe activar tu cuenta para que puedas ver pedidos.</p></section>`;
    return;
  }
  raiz.innerHTML = `
    <h2>Pedidos listos para llevar <span id="n-disp" class="badge">0</span></h2><div id="disp" class="tarjetas"></div>
    <h2>Mis entregas en camino</h2><div id="mias" class="tarjetas"></div>
    <h2>Entregadas</h2><ul id="hist" class="lista"></ul>`;
  const q = (s) => raiz.querySelector(s);
  const mapa = (d) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d)}`;

  const tarjeta = (p, boton) => `
    <article class="tarjeta"><header><strong>#${esc(p.id.slice(0, 5).toUpperCase())}</strong><strong>${dinero(p.total)}</strong></header>
      <p class="meta">${esc(p.nombre)} · <a href="tel:${esc(p.telefono)}">${esc(p.telefono)}</a><br>${esc(p.direccion)}</p>
      <ul>${p.items.map((i) => `<li>${esc(i.cantidad)} × ${esc(i.nombre)}</li>`).join("")}</ul>
      ${p.notas ? `<p class="meta">Nota: ${esc(p.notas)}</p>` : ""}
      <div class="acciones">${boton}<a class="mapa" href="${mapa(p.direccion)}" target="_blank" rel="noopener">Ver mapa</a></div></article>`;

  alLimpiar(escucharDisponibles((ps) => {
    q("#n-disp").textContent = ps.length;
    q("#disp").innerHTML = ps.length ? ps.map((p) => tarjeta(p, `<button data-tomar="${p.id}">Tomar pedido</button>`)).join("")
      : "<p>No hay pedidos listos por ahora.</p>";
  }));
  alLimpiar(escucharMisEntregas(usuario.uid, (ps) => {
    const en = ps.filter((p) => p.estado === "en_camino"), ok = ps.filter((p) => p.estado === "entregado");
    q("#mias").innerHTML = en.length ? en.map((p) => tarjeta(p, `<button data-fin="${p.id}">Marcar entregado</button>`)).join("")
      : "<p>No tienes entregas en camino.</p>";
    q("#hist").innerHTML = ok.slice(0, 10).map((p) => `<li><span>#${esc(p.id.slice(0, 5).toUpperCase())} · ${esc(p.direccion)}</span><strong>${dinero(p.total)}</strong></li>`).join("")
      || `<li class="vacio">Sin entregas completadas.</li>`;
  }));

  raiz.addEventListener("click", async (e) => {
    const d = e.target.dataset;
    try {
      if (d.tomar) await tomarPedido(d.tomar, usuario.uid, perfil.nombre || "Repartidor");
      if (d.fin) await cambiarEstado(d.fin, "entregado");
    } catch { toast("No se pudo actualizar. Quizá otro repartidor lo tomó primero.", "error"); }
  });
}
