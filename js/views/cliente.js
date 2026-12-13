// Vista del CLIENTE: arma su plato de buffet, agrega extras, envía el pedido y lo sigue en vivo.
import { getState, subscribe, agregarLinea, cambiarCantidad, vaciarCarrito, subtotal } from "../state.js";
import { PLATOS, ESTACIONES, ENVIO, crearPedido, escucharMisPedidos, cambiarEstado } from "../datos.js";
import { esc, dinero, toast, alLimpiar, etiqueta } from "../ui.js";

export function montar(raiz) {
  const { menu, usuario } = getState();
  const buffet = menu.filter((m) => ESTACIONES.includes(m.categoria));
  const extras = menu.filter((m) => !ESTACIONES.includes(m.categoria));
  let tam = PLATOS[1], sel = [];
  const q = (s) => raiz.querySelector(s);

  raiz.innerHTML = `
  <div class="cols">
    <div>
      <h2>1 · Elige el tamaño de tu plato</h2><div id="tams" class="pills"></div>
      <h2>2 · Sírvete del buffet <small id="cont"></small></h2>
      <div id="estaciones"></div>
      <button id="add-plato" class="primario">Agregar plato al carrito</button>
      <h2>Extras</h2><div id="extras" class="grid"></div>
      <h2>Tus pedidos</h2><ul id="mis" class="lista"></ul>
    </div>
    <aside class="carrito" aria-label="Carrito">
      <h2>Tu pedido</h2>
      <ul id="lineas" class="lineas"></ul>
      <dl class="totales"><dt>Subtotal</dt><dd id="t-sub"></dd><dt>Envío</dt><dd id="t-env"></dd><dt>Total</dt><dd id="t-tot"></dd></dl>
      <div class="form">
        <label>Nombre <input id="f-nombre" autocomplete="name"></label>
        <label>Teléfono <input id="f-tel" type="tel" autocomplete="tel"></label>
        <label>Entrega <select id="f-tipo"><option value="recoger">Recoger en el local</option>
          <option value="domicilio">Domicilio (+${dinero(ENVIO)})</option></select></label>
        <label id="l-dir" hidden>Dirección <input id="f-dir" autocomplete="street-address"></label>
        <label>Notas <textarea id="f-notas" rows="2" placeholder="Sin ají, poco arroz…"></textarea></label>
        <button id="enviar" class="primario">Enviar pedido</button>
        <p id="msg" class="msg" role="status"></p>
      </div>
    </aside>
  </div>`;

  /* ---- Pintado ---- */
  const pintarTams = () => q("#tams").innerHTML = PLATOS.map((p) =>
    `<button class="pill ${p.id === tam.id ? "activa" : ""}" data-tam="${p.id}">${p.nombre}<br><small>${dinero(p.precio)} · ${p.max} porciones</small></button>`).join("");

  const pintarEstaciones = () => {
    q("#cont").textContent = `${sel.length}/${tam.max} porciones`;
    q("#estaciones").innerHTML = ESTACIONES.map((e) => {
      const its = buffet.filter((m) => m.categoria === e);
      if (!its.length) return "";
      return `<h3>${e}</h3><div class="grid">${its.map((m) => `
        <button class="opcion ${sel.includes(m.id) ? "activa" : ""}" data-sel="${esc(m.id)}" aria-pressed="${sel.includes(m.id)}">
          <span aria-hidden="true">${esc(m.emoji || "🍽️")}</span>${esc(m.nombre)}</button>`).join("")}</div>`;
    }).join("") || "<p>El buffet aún no tiene platos disponibles.</p>";
  };

  q("#extras").innerHTML = extras.map((m) => `
    <button class="opcion" data-extra="${esc(m.id)}"><span aria-hidden="true">${esc(m.emoji || "🍽️")}</span>${esc(m.nombre)}
    <small>${dinero(m.precio)} · agregar</small></button>`).join("") || "<p>Sin extras por ahora.</p>";

  const envio = () => (q("#f-tipo").value === "domicilio" ? ENVIO : 0);
  const pintarCarrito = () => {
    const c = getState().carrito;
    q("#lineas").innerHTML = c.length ? c.map((l) => `
      <li><span>${esc(l.nombre)}${l.detalle ? `<small>${esc(l.detalle)}</small>` : ""}</span>
      <span class="cant"><button data-menos="${esc(l.clave)}" aria-label="Quitar uno">−</button>${l.cantidad}
      <button data-mas="${esc(l.clave)}" aria-label="Agregar uno">+</button></span>
      <strong>${dinero(l.precio * l.cantidad)}</strong></li>`).join("") : "<li>Tu carrito está vacío.</li>";
    const sub = subtotal(), env = c.length ? envio() : 0;
    q("#t-sub").textContent = dinero(sub); q("#t-env").textContent = dinero(env); q("#t-tot").textContent = dinero(sub + env);
  };
  alLimpiar(subscribe(pintarCarrito));

  /* ---- Eventos ---- */
  raiz.addEventListener("click", async (e) => {
    const d = e.target.closest("button")?.dataset || {};
    if (d.tam) { tam = PLATOS.find((p) => p.id === d.tam); sel = sel.slice(0, tam.max); pintarTams(); pintarEstaciones(); }
    if (d.sel) {
      if (sel.includes(d.sel)) sel = sel.filter((x) => x !== d.sel);
      else if (sel.length >= tam.max) return toast(`El plato ${tam.nombre.toLowerCase()} admite ${tam.max} porciones.`, "error");
      else sel.push(d.sel);
      pintarEstaciones();
    }
    if (d.extra) {
      const m = extras.find((x) => x.id === d.extra);
      agregarLinea({ clave: "extra|" + m.id, nombre: m.nombre, detalle: "", precio: Number(m.precio) });
    }
    if (d.mas) cambiarCantidad(d.mas, 1);
    if (d.menos) cambiarCantidad(d.menos, -1);
    if (d.cancelar) cambiarEstado(d.cancelar, "cancelado").catch(() => toast("No se pudo cancelar.", "error"));
  });

  q("#add-plato").onclick = () => {
    if (!sel.length) return toast("Elige al menos una porción del buffet.", "error");
    const nombres = sel.map((id) => buffet.find((m) => m.id === id)?.nombre).filter(Boolean);
    agregarLinea({ clave: `plato|${tam.id}|${[...sel].sort().join(",")}`, nombre: `Plato ${tam.nombre.toLowerCase()}`,
      detalle: nombres.join(", "), precio: tam.precio });
    sel = []; pintarEstaciones(); toast("Plato agregado al carrito.");
  };
  q("#f-tipo").onchange = () => { q("#l-dir").hidden = q("#f-tipo").value !== "domicilio"; pintarCarrito(); };

  q("#enviar").onclick = async () => {
    const msg = q("#msg"), c = getState().carrito;
    const error = (t) => { msg.textContent = t; msg.className = "msg error"; };
    const nombre = q("#f-nombre").value.trim(), telefono = q("#f-tel").value.trim();
    const tipo = q("#f-tipo").value, direccion = q("#f-dir").value.trim();
    if (!c.length) return error("Agrega al menos un plato o extra.");
    if (!nombre || !telefono) return error("Escribe tu nombre y teléfono.");
    if (tipo === "domicilio" && !direccion) return error("Escribe la dirección de entrega.");
    if (!usuario) return error("Sin sesión. Recarga la página.");
    const sub = subtotal(), env = envio();
    q("#enviar").disabled = true;
    try {
      await crearPedido({ uid: usuario.uid, nombre, telefono, tipo, direccion, notas: q("#f-notas").value.trim(),
        items: c.map(({ nombre, detalle, precio, cantidad }) => ({ nombre, detalle, precio, cantidad })),
        subtotal: sub, envio: env, total: Math.round((sub + env) * 100) / 100 });
      vaciarCarrito(); msg.textContent = "¡Pedido enviado! Síguelo abajo en «Tus pedidos»."; msg.className = "msg";
    } catch (err) { console.error(err); error("No se pudo enviar el pedido. Inténtalo otra vez."); }
    finally { q("#enviar").disabled = false; }
  };

  /* ---- Seguimiento en vivo ---- */
  if (usuario) alLimpiar(escucharMisPedidos(usuario.uid, (ps) => {
    q("#mis").innerHTML = ps.length ? ps.map((p) => `
      <li><span>#${esc(p.id.slice(0, 5).toUpperCase())} · ${p.items.length} ítem(s) · ${dinero(p.total)}
        ${p.estado === "en_camino" && p.repartidorNombre ? `<small>Lo lleva ${esc(p.repartidorNombre)}</small>` : ""}</span>
      <span>${etiqueta(p.estado)} ${p.estado === "pendiente" ? `<button class="mini" data-cancelar="${p.id}">Cancelar</button>` : ""}</span></li>`).join("")
      : `<li class="vacio">Aún no has hecho pedidos.</li>`;
  }));

  pintarTams(); pintarEstaciones(); pintarCarrito();
}
