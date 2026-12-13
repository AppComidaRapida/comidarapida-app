// Estados del pedido y quién puede avanzarlos.
//   pendiente → preparando → listo → (recoger) entregado
//                                  → (domicilio) en_camino → entregado   [repartidor]
export const ESTADOS = {
  pendiente: "Pendiente", preparando: "Preparando", listo: "Listo",
  en_camino: "En camino", entregado: "Entregado", cancelado: "Cancelado"
};
export const ACTIVOS = ["pendiente", "preparando", "listo", "en_camino"];
export const CANCELABLES_ADMIN = ["pendiente", "preparando", "listo"];

// Siguiente paso que puede dar el ADMINISTRADOR: [estadoNuevo, textoDelBoton] o null.
export function siguienteAdmin(p) {
  if (p.estado === "pendiente") return ["preparando", "Empezar a preparar"];
  if (p.estado === "preparando") return ["listo", "Marcar listo"];
  if (p.estado === "listo" && p.tipo === "recoger") return ["entregado", "Entregado al cliente"];
  return null; // los pedidos a domicilio listos los toma un repartidor
}
