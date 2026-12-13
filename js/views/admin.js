// Vista del ADMINISTRADOR: pedidos, menú y aprobación de repartidores.
import { escucharPedidosAdmin, cambiarEstado, escucharMenu, guardarPlato, marcarPlato, borrarPlato,
  cargarMenuBase, escucharRepartidores, activarRepartidor, CATEGORIAS } from "../datos.js";
import { ACTIVOS, CANCELABLES_ADMIN, ESTADOS, siguienteAdmin } from "../estados.js";
import { esc, dinero, hora, etiqueta, alLimpiar, toast } from "../ui.js";

export function montar(raiz) {
  const q = (s) => raiz.querySelector(s);
  let pedidos = [], filtro = "activos", primera = true;

  raiz.innerHTML = `
  <nav class="pestanas">
    <button data-tab="pedidos" class="activa">Pedidos <span id="n-pend" class="badge">0</span></button>
    <button data-tab="menu">Menú</button>
    <button data-tab="reparto">Repartidores <span id="n-sol" class="badge">0</span></button>
  </nav>
  <section id="tab-pedidos">
    <div class="resumen"><div><strong id="r-act">0</strong>activos</div><div><strong id="r-hoy">$0.00</strong>ventas de hoy</div></div>
    <nav id="filtros" class="pills"></nav><div id="lista" class="tarjetas"></div>
  </section>
  <section id="tab-menu" hidden>
    <div class="alta"><h2>Agregar plato</h2>
      <label>Nombre <input id="m-nombre"></label>
      <label>Categoría <select id="m-cat">${CATEGORIAS.map((c) => `<option>${c}</option>`).join("")}</select></label>
      <label>Emoji <input id="m-emoji" maxlength="4"></label>
      <label>Precio (solo extras: bebidas y postres) <input id="m-precio" type="number" step="0.01" min="0"></label>
      <button id="m-add" class="primario">Guardar</button>
      <button id="m-seed" class="secundario">Cargar menú de ejemplo</button></div>
    <div id="lista-menu"></div>
  </section>
  <section id="tab-reparto" hidden><div id="lista-rep" class="lista"></div></section>`;

  raiz.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => {
    raiz.querySelectorAll("[data-tab]").forEach((x) => x.classList.toggle("activa", x === b));
    ["pedidos", "menu", "reparto"].forEach((t) => q("#tab-" + t).hidden = t !== b.dataset.tab);
  });

  /* ---- Pedidos ---- */
  const pintarPedidos = () => {
    const hoy = new Date().toDateString();
    q("#n-pend").textContent = pedidos.filter((p) => p.estado === "pendiente").length;
    q("#r-act").textContent = pedidos.filter((p) => ACTIVOS.includes(p.estado)).length;
    q("#r-hoy").textContent = dinero(pedidos.filter((p) => p.estado === "entregado" && p.creado?.toDate?.().toDateString() === hoy)
      .reduce((s, p) => s + p.total, 0));
    q("#filtros").innerHTML = ["activos", ...Object.keys(ESTADOS)].map((f) =>
      `<button class="pill ${f === filtro ? "activa" : ""}" data-f="${f}">${f === "activos" ? "Activos" : ESTADOS[f]}</button>`).join("");
    const ver = pedidos.filter((p) => (filtro === "activos" ? ACTIVOS.includes(p.estado) : p.estado === filtro));
    q("#lista").innerHTML = ver.length ? ver.map((p) => {
      const sig = siguienteAdmin(p), canc = CANCELABLES_ADMIN.includes(p.estado);
      return `<article class="tarjeta ${p.estado === "pendiente" ? "nuevo" : ""}">
        <header><strong>#${esc(p.id.slice(0, 5).toUpperCase())} · ${hora(p.creado)}</strong>${etiqueta(p.estado)}</header>
        <p class="meta">${esc(p.nombre)} · ${esc(p.telefono)}<br>${p.tipo === "domicilio" ? "Domicilio: " + esc(p.direccion) : "Recoge en el local"}
          ${p.repartidorNombre ? `<br>Repartidor: ${esc(p.repartidorNombre)}` : ""}</p>
        <ul>${p.items.map((i) => `<li>${esc(i.cantidad)} × ${esc(i.nombre)}${i.detalle ? ` <small>(${esc(i.detalle)})</small>` : ""}</li>`).join("")}</ul>
        ${p.notas ? `<p class="meta">Nota: ${esc(p.notas)}</p>` : ""}<strong>${dinero(p.total)}</strong>
        ${p.estado === "listo" && p.tipo === "domicilio" ? `<p class="meta">Esperando repartidor…</p>` : ""}
        ${sig || canc ? `<div class="acciones">${sig ? `<button data-id="${p.id}" data-estado="${sig[0]}">${sig[1]}</button>` : ""}
          ${canc ? `<button class="cancelar" data-id="${p.id}" data-estado="cancelado">Cancelar</button>` : ""}</div>` : ""}
      </article>`;
    }).join("") : "<p>No hay pedidos en esta vista.</p>";
  };
  alLimpiar(escucharPedidosAdmin((ps) => {
    if (!primera && ps.some((p) => !pedidos.find((x) => x.id === p.id))) document.title = "🔔 Nuevo pedido";
    primera = false; pedidos = ps; pintarPedidos();
  }, (e) => toast("No se pudieron leer los pedidos: " + e.message, "error")));

  /* ---- Menú ---- */
  alLimpiar(escucharMenu((items) => {
    q("#lista-menu").innerHTML = items.length ? items.map((m) => `
      <div class="fila-menu ${m.disponible === false ? "off" : ""}">
        <span>${esc(m.emoji)} <strong>${esc(m.nombre)}</strong> · ${esc(m.categoria)}${m.precio ? " · " + dinero(m.precio) : ""}</span>
        <span><button data-toggle="${m.id}" data-disp="${m.disponible !== false}">${m.disponible === false ? "Activar" : "Agotado"}</button>
        <button data-borrar="${m.id}">Eliminar</button></span></div>`).join("")
      : "<p>El menú está vacío. Agrega platos o carga el menú de ejemplo.</p>";
  }));
  q("#m-add").onclick = async () => {
    const nombre = q("#m-nombre").value.trim(), categoria = q("#m-cat").value, precio = parseFloat(q("#m-precio").value);
    const extra = categoria === "Bebidas" || categoria === "Postres";
    if (!nombre || (extra && !(precio >= 0))) return toast("Completa el nombre (y el precio si es extra).", "error");
    await guardarPlato({ nombre, categoria, emoji: q("#m-emoji").value.trim() || "🍽️", ...(extra ? { precio } : {}) });
    ["#m-nombre", "#m-emoji", "#m-precio"].forEach((s) => q(s).value = "");
  };
  q("#m-seed").onclick = async () => { if (confirm("¿Cargar el menú de ejemplo?")) await cargarMenuBase(); };

  /* ---- Repartidores ---- */
  alLimpiar(escucharRepartidores((rs) => {
    q("#n-sol").textContent = rs.filter((r) => !r.activo).length;
    q("#lista-rep").innerHTML = rs.length ? rs.map((r) => `
      <li><span>${esc(r.nombre)} <small>${esc(r.correo)}</small></span>
      <button class="${r.activo ? "mini" : "secundario"}" data-rep="${r.id}" data-activo="${!r.activo}">${r.activo ? "Desactivar" : "Activar"}</button></li>`).join("")
      : `<li class="vacio">Aún no hay repartidores registrados.</li>`;
  }));

  raiz.addEventListener("click", async (e) => {
    const d = e.target.dataset;
    try {
      if (d.f) { filtro = d.f; pintarPedidos(); }
      if (d.id && d.estado) { document.title = "Brasa Express · Buffet rápido"; await cambiarEstado(d.id, d.estado); }
      if (d.toggle) await marcarPlato(d.toggle, d.disp !== "true");
      if (d.borrar && confirm("¿Eliminar este plato?")) await borrarPlato(d.borrar);
      if (d.rep) await activarRepartidor(d.rep, d.activo === "true");
    } catch (err) { toast("No se pudo completar la acción: " + err.message, "error"); }
  });
}
